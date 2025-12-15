// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import {Script} from "forge-std/Script.sol";
import {SelfDailyReward} from "../src/SelfDailyReward.sol";
import {DRIPv1} from "../src/DRIPv1.sol";
import {IERC20Metadata} from "@openzeppelin-contracts/interfaces/IERC20Metadata.sol";
import "@openzeppelin-contracts/proxy/ERC1967/ERC1967Proxy.sol";


contract DeploySelfDailyReward is Script {
    SelfDailyReward public dailyRewardImpl;
    DRIPv1 public dripImpl;

    function setUp() public {}

    function run() public {
        address identityVerificationHub = vm.envAddress("IDENTITY_VERIFICATION_HUB_ADDRESS");
        uint256 privateKey = uint256(vm.envBytes32("PRIVATE_KEY"));
        address pubKey = vm.addr(privateKey);

        vm.startBroadcast(privateKey);

        dripImpl = new DRIPv1();

        ERC1967Proxy dripProxy = new ERC1967Proxy(address(dripImpl),
            abi.encodeCall(dripImpl.initialize, (pubKey)));

        dailyRewardImpl = new SelfDailyReward();

        ERC1967Proxy dailyRewardProxy = new ERC1967Proxy(address(dailyRewardImpl),
        abi.encodeCall(dailyRewardImpl.initialize, (
            pubKey,
            address(dripProxy),
            IERC20Metadata(address(dripProxy)).decimals(),
            1 days,
            10200,
            20000,
            identityVerificationHub
        )));

        DRIPv1(address(dripProxy)).setMinter(address(dailyRewardProxy));

        vm.stopBroadcast();
    }
}
