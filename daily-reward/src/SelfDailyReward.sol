// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import {SelfVerificationRootUpgradeable} from "@selfxyz/abstract/SelfVerificationRootUpgradeable.sol";
import {IIdentityVerificationHubV2} from "@selfxyz/interfaces/IIdentityVerificationHubV2.sol";
import {SelfUtils} from "@selfxyz/libraries/SelfUtils.sol";
import {SelfStructs} from "@selfxyz/libraries/SelfStructs.sol";
import {ISelfVerificationRoot} from "@selfxyz/interfaces/ISelfVerificationRoot.sol";
import {Initializable} from "@openzeppelin-upgradeable/proxy/utils/Initializable.sol";
import {AccessControlUpgradeable} from "@openzeppelin-upgradeable/access/AccessControlUpgradeable.sol";
import {UUPSUpgradeable} from "@openzeppelin-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import {IERC20Metadata} from "@openzeppelin-contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {DRIPv1} from "./DRIPv1.sol";
import "@openzeppelin-contracts/utils/math/Math.sol";

contract SelfDailyReward is
    Initializable,
    SelfVerificationRootUpgradeable,
    AccessControlUpgradeable,
    UUPSUpgradeable
{

    /*****************************/
    /*                           */
    /*         CONSTANTS         */
    /*                           */
    /*****************************/

    string public constant SCOPE_SEED = "SelfDailyReward.sol";

    uint256 private constant STREAK_MULTIPLIER_DENOMINATOR = 100000;

    /*****************************/
    /*                           */
    /*          STORAGE          */
    /*                           */
    /*****************************/

    struct ClaimStatus {
        address _user;
        uint256 _lastClaim;
        uint64 _streak;
    }

    struct SelfDailyRewardStorage {
        bytes32 verificationConfigId;
        DRIPv1 _rewardToken;
        uint256 _baseRewardAmount;
        uint256 _refresh;
        uint256 _streakMultiplier; // 5 decimal precision
        uint256 _streakMultiplierCap;
        mapping(address user => uint256 nullifier) _users;
        mapping(uint256 nullifier => ClaimStatus claim) _claims;
    }

    // keccak256(abi.encode(uint256(keccak256("self.storage.SelfDailyReward")) - 1)) & ~bytes32(uint256(0xff))
    bytes32 private constant SelfDailyRewardStorageLocation =
        0x017b0b3875b7e1ce930289750951813e1c2582fb18e22f349b24ff2a188c6500;


    function _getSelfDailyRewardStorage()
        private
        pure
        returns (SelfDailyRewardStorage storage $)
    {
        assembly {
            $.slot := SelfDailyRewardStorageLocation
        }
    }

    /****************************/
    /*                          */
    /*       INITIALIZERS       */
    /*                          */
    /****************************/

    constructor() {
        _disableInitializers();
    }

    function initialize(
        SelfUtils.UnformattedVerificationConfigV2 memory _verificationConfig,
        address _governance,
        address _rewardToken,
        uint256 _baseRewardAmount,
        uint256 _refresh,
        uint256 _streakMultiplier, // 5 decimal precision
        uint256 _streakMultiplierCap,
        address _identityVerificationHub
    )
        public
        initializer
    {
        SelfDailyRewardStorage storage $ = _getSelfDailyRewardStorage();

        __AccessControl_init();
        __SelfVerificationRoot_init(_identityVerificationHub, SCOPE_SEED);

        if(_governance == address(0)) revert ZeroAddress();
        _grantRole(DEFAULT_ADMIN_ROLE, _governance);

        $._rewardToken = DRIPv1(_rewardToken);
        $._baseRewardAmount = _baseRewardAmount;
        $._refresh = _refresh;
        $._streakMultiplier = _streakMultiplier;
        $._streakMultiplierCap = _streakMultiplierCap;

        SelfStructs.VerificationConfigV2 memory config = SelfUtils.formatVerificationConfigV2(_verificationConfig);
        $.verificationConfigId = IIdentityVerificationHubV2(_identityVerificationHub)
            .setVerificationConfigV2(config);
    }

    /****************************/
    /*                          */
    /*          EVENTS          */
    /*                          */
    /****************************/

    event UserVerified(address user);

    event RewardClaimed(address user, uint64 streak);

    /****************************/
    /*                          */
    /*          ERRORS          */
    /*                          */
    /****************************/

    error ZeroAddress();

    error TooFast(uint256 timeLeft);

    error NotVerified(address user);

    error InvalidVerifier();

    /****************************/
    /*                          */
    /*         EXTERNAL         */
    /*                          */
    /****************************/

    function rewardToken()
        external
        view
        returns(address)
    {
        SelfDailyRewardStorage storage $ = _getSelfDailyRewardStorage();

        return address($._rewardToken);
    }

    function baseReward()
        external
        view
        returns(uint256)
    {
        SelfDailyRewardStorage storage $ = _getSelfDailyRewardStorage();

        return $._baseRewardAmount;
    }

    function streakMultiplier()
        external
        view
        returns(uint256)
    {
        SelfDailyRewardStorage storage $ = _getSelfDailyRewardStorage();

        return $._streakMultiplier;
    }

    function isVerified(address user)
        external
        view
        returns(bool)
    {
        SelfDailyRewardStorage storage $ = _getSelfDailyRewardStorage();

        return $._users[user] != 0;
    }

    function streak(address user)
        external
        view
        returns(uint64)
    {
        SelfDailyRewardStorage storage $ = _getSelfDailyRewardStorage();

        return $._claims[$._users[user]]._streak;
    }

    function nextClaim(address user)
        external
        view
        returns(uint256)
    {
        SelfDailyRewardStorage storage $ = _getSelfDailyRewardStorage();

        if(block.timestamp > $._claims[$._users[user]]._lastClaim + $._refresh) {
            return 0;
        }

        return ($._claims[$._users[user]]._lastClaim + $._refresh) - block.timestamp;
    }

    function updateRewardToken(address newToken)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        SelfDailyRewardStorage storage $ = _getSelfDailyRewardStorage();

        $._rewardToken = DRIPv1(newToken);
    }

    function updateBaseReward(uint256 newBaseRewardAmount)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        SelfDailyRewardStorage storage $ = _getSelfDailyRewardStorage();

        $._baseRewardAmount = newBaseRewardAmount;
    }

    function updateRefresh(uint256 newRefresh)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        SelfDailyRewardStorage storage $ = _getSelfDailyRewardStorage();

        $._refresh = newRefresh;
    }

    function updateStreakMultiplier(uint256 newStreakMultiplier)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        SelfDailyRewardStorage storage $ = _getSelfDailyRewardStorage();

        $._streakMultiplier = newStreakMultiplier;
    }

    function updateStreakMultiplierCap(uint64 newStreakMultiplierCap)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        SelfDailyRewardStorage storage $ = _getSelfDailyRewardStorage();

        $._streakMultiplierCap = newStreakMultiplierCap;
    }

    function claim()
        external
    {
        SelfDailyRewardStorage storage $ = _getSelfDailyRewardStorage();

        if($._users[_msgSender()] == 0) {
            revert NotVerified(_msgSender());
        }

        if(block.timestamp < $._claims[$._users[_msgSender()]]._lastClaim + $._refresh) {
            revert TooFast(block.timestamp - ($._claims[$._users[_msgSender()]]._lastClaim + $._refresh));
        }

        if(block.timestamp > $._claims[$._users[_msgSender()]]._lastClaim + (2 * $._refresh)) {
            $._claims[$._users[_msgSender()]]._streak = 0;
        }

        uint256 amount = _calculateRewardAmount($._claims[$._users[_msgSender()]]._streak);

        $._claims[$._users[_msgSender()]]._lastClaim = block.timestamp;

        $._rewardToken.mint(_msgSender(), amount);

        emit RewardClaimed(_msgSender(), $._claims[$._users[_msgSender()]]._streak);
    }


        // DRIPv1 _rewardToken;
        // uint256 _baseRewardAmount;
        // uint256 _refresh;
        // uint256 _streakMultiplier; // 5 decimal precision
        // uint8 _streakMultiplierCap;

    /****************************/
    /*                          */
    /*           HOOK          */
    /*                          */
    /****************************/


    function customVerificationHook(
        ISelfVerificationRoot.GenericDiscloseOutputV2 memory output,
        bytes memory /* userData */
    ) internal override {
        SelfDailyRewardStorage storage $ = _getSelfDailyRewardStorage();

        if(address(uint160(output.userIdentifier)) != _msgSender()) {
            revert InvalidVerifier();
        }

        if(_msgSender() != $._claims[output.nullifier]._user) {
            delete $._users[$._claims[output.nullifier]._user];
            $._claims[output.nullifier]._user = _msgSender();
            $._users[_msgSender()] = output.nullifier;
        }

        emit UserVerified(_msgSender());
    }

    function getConfigId(
        bytes32,
        bytes32,
        bytes memory
    ) public view override returns(bytes32) {
        SelfDailyRewardStorage storage $ = _getSelfDailyRewardStorage();

        return $.verificationConfigId;
    }

    /****************************/
    /*                          */
    /*         INTERNAL         */
    /*                          */
    /****************************/

    function _calculateRewardAmount(
        uint64 streak
    )
        internal
        view
        returns(uint256 amount)
    {
        SelfDailyRewardStorage storage $ = _getSelfDailyRewardStorage();

        uint256 multiplier = STREAK_MULTIPLIER_DENOMINATOR;
        for (uint64 i = 0; i < streak; i++) {
            multiplier = Math.mulDiv(multiplier, $._streakMultiplier, STREAK_MULTIPLIER_DENOMINATOR);
            if(multiplier >= $._streakMultiplierCap) {
                return Math.mulDiv(
                    $._streakMultiplierCap,
                    IERC20Metadata(address($._rewardToken)).decimals(),
                    STREAK_MULTIPLIER_DENOMINATOR
                );
            }
        }

        return Math.mulDiv(
            multiplier,
            IERC20Metadata(address($._rewardToken)).decimals(),
            STREAK_MULTIPLIER_DENOMINATOR
        );
    }



    function _authorizeUpgrade(address newImplementation)
        internal
        virtual
        override
        onlyRole(DEFAULT_ADMIN_ROLE)
    {}
}
