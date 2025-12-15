// SPDX-License-Identifier: UNLICENSED

pragma solidity ^0.8.26;

import "@openzeppelin/contracts-upgradeable/token/ERC20/ERC20Upgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";
import {UUPSUpgradeable} from "@openzeppelin-contracts/proxy/utils/UUPSUpgradeable.sol";

contract DRIPv1 is ERC20Upgradeable, AccessControlUpgradeable, UUPSUpgradeable {
    bytes32 public constant MINTER = keccak256("MINTER");

    string private constant SYMBOL = "DRIP";

    struct DripStorage {
        address _minter;
    }

    error ZeroAddress();

    // keccak256(abi.encode(uint256(keccak256("Self.storage.DRIPv1")) - 1)) & ~bytes32(uint256(0xff))
    bytes32 private constant DripStorageLocation = 0xf783723cb9c53d81021096ae778edbc2a366e02639d6926d301515d5d6ffaf00;

    function _getDripStorage() private pure returns (DripStorage storage $) {
        assembly {
            $.slot := DripStorageLocation
        }
    }

    constructor() {
        _disableInitializers();
    }

    function initialize(address _governance) public initializer {
        __AccessControl_init();

        // Check for zero addresses.
        if (_governance == address(0)) revert ZeroAddress();
        _grantRole(DEFAULT_ADMIN_ROLE, _governance);

        __ERC20_init("Drip", SYMBOL);
    }

    function setMinter(address impl) external onlyRole(DEFAULT_ADMIN_ROLE) {
        DripStorage storage $ = _getDripStorage();

        _revokeRole(MINTER, $._minter);
        _grantRole(MINTER, impl);

        $._minter = impl;
    }

    function mint(address to, uint256 amount) external onlyRole(MINTER) {
        _mint(to, amount);
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override onlyRole(DEFAULT_ADMIN_ROLE) {}
}
