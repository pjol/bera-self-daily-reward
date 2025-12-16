// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import {Script} from "forge-std/Script.sol";
import {SelfDailyReward} from "../src/SelfDailyReward.sol";
import {DRIPv1} from "../src/DRIPv1.sol";
import {IERC20Metadata} from "@openzeppelin-contracts/interfaces/IERC20Metadata.sol";
import {SelfUtils} from "@selfxyz/libraries/SelfUtils.sol";
import "@openzeppelin-contracts/proxy/ERC1967/ERC1967Proxy.sol";


contract DeploySelfDailyReward is Script {

    function setUp() public {}

    function run() public {
        uint256 privateKey = uint256(vm.envBytes32("PRIVATE_KEY"));
        address pubKey = vm.addr(privateKey);

        vm.startBroadcast(privateKey);

        address dripProxy = _initDrip(pubKey);

        address dailyRewardProxy = _initSelfDailyReward(pubKey, dripProxy);

        DRIPv1(dripProxy).setMinter(dailyRewardProxy);

        vm.stopBroadcast();
    }


    function _initDrip(address pubKey) public returns(address) {
        DRIPv1 dripImpl = new DRIPv1();

        ERC1967Proxy dripProxy = new ERC1967Proxy(address(dripImpl),
            abi.encodeCall(dripImpl.initialize, (pubKey)));


        return address(dripProxy);
    }

    function _initSelfDailyReward(address pubKey, address dripProxy) public returns(address) {
        address identityVerificationHub = vm.envAddress("IDENTITY_VERIFICATION_HUB_ADDRESS");

        SelfDailyReward dailyRewardImpl = new SelfDailyReward();

        string[] memory forbiddenCountries = new string[](0);
        SelfUtils.UnformattedVerificationConfigV2 memory verificationConfig = SelfUtils.UnformattedVerificationConfigV2({
            olderThan: 0,
            forbiddenCountries: forbiddenCountries,
            ofacEnabled: false
        });

        ERC1967Proxy dailyRewardProxy = new ERC1967Proxy(address(dailyRewardImpl),
        abi.encodeCall(dailyRewardImpl.initialize, (
            verificationConfig,
            pubKey,
            dripProxy,
            IERC20Metadata(dripProxy).decimals(),
            1 days,
            10200,
            20000,
            identityVerificationHub
        )));

        return address(dailyRewardProxy);
    }
}

