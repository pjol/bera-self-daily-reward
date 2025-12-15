// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {SelfDailyReward} from "../src/SelfDailyReward.sol";

contract SelfDailyRewardStorage is Script {
    function setUp() public {}

    function run() public {
      bytes32 dailyRewardSlot = keccak256(abi.encode(uint256(keccak256("self.storage.SelfDailyReward")) - 1)) & ~bytes32(uint256(0xff));
      console.log("SelfDailyReward", vm.toString(dailyRewardSlot));

      bytes32 dripTokenSlot = keccak256(abi.encode(uint256(keccak256("self.storage.DRIPv1")) - 1)) & ~bytes32(uint256(0xff));
      console.log("Drip Token", vm.toString(dripTokenSlot));

    }
}
