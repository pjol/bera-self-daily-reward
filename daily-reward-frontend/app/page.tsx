"use client"

import { usePrivy, useWallets } from "@privy-io/react-auth";
import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogBody, DialogFooter, DialogHeader, Spinner } from "@material-tailwind/react";
import { CheckCircledIcon, EnterIcon, ExitIcon, OpacityIcon } from "@radix-ui/react-icons";
import { SelfApp, SelfAppBuilder, SelfQRcodeWrapper } from "@selfxyz/qrcode"
import { Address, createPublicClient, createWalletClient, custom, decodeFunctionResult, encodeAbiParameters, encodeFunctionData, encodePacked, formatTransaction, Hex, http, pad, padHex, toHex, WalletClient } from "viem";
import { decodeErrorResult, ContractFunctionExecutionError } from 'viem'
import { CHAIN } from "@/chain.config";
import SelfDailyRewardABI from "../abi/SelfDailyReward.json"
import DRIPv1ABI from "../abi/DRIPv1.json"
import { SelfProof } from "@/types/SelfProof";
import { getuid } from "process";
import { simulateContract } from "viem/actions";

type PrivyStatus = "loading" | "authenticated" | "unauthenticated"

const Unauthenticated = new Error("User not authenticated.")

export default function Home() {
  const { login, logout, user, ready, authenticated } = usePrivy();
  const { wallets } = useWallets();

  const [loading, setLoading] = useState<boolean>(false);
  const [verified, setVerified] = useState<boolean>(false);
  const [verifiedLoading, setVerifiedLoading] = useState<boolean>(false);
  const [dripBalance, setDripBalance] = useState<bigint | null>(null);
  const [streak, setStreak] = useState<bigint | null>(null);
  const [waitTime, setWaitTime] = useState<bigint | null>(null);
  const [verifyModalOpen, setVerifyModalOpen] = useState<boolean>(false);
  const [verificationError, setVerificationError] = useState<string | undefined>();
  const [selfApp, setSelfApp] = useState<SelfApp | null>(null);

  const status: PrivyStatus = useMemo(() => {
    if(loading) return "loading"
    if(!ready) return "loading"
    if(!authenticated) return "unauthenticated"
    return "authenticated"
  }, [ready, authenticated, loading])

  useEffect(() => {
    if(!user) return

    const app = new SelfAppBuilder({
      version: 2,
      appName: process.env.NEXT_PUBLIC_SELF_APP_NAME || "Daily Claim",
      scope: process.env.NEXT_PUBLIC_DAILY_CLAIM_SCOPE || "daily-claim",
      endpoint: process.env.NEXT_PUBLIC_CALLBACK_URL || "/api/callback",
      endpointType: "https",
      chainID: 80069,
      logoBase64: "/icon.png",
      userId: user?.wallet?.address,
      userIdType: "hex",
      disclosures: {
        minimumAge: 0,
        excludedCountries: [],
        ofac: false
      }
    }).build()
    setSelfApp(app)

  }, [user])

  useEffect(() => {
    if(!user) {
      setVerified(false)
      return
    }

    getUserVerified()
    getDripBalance()
    getStreak()
    getWaitTime()
  }, [user])

  const userLogin = async () => {
    setLoading(true)
    try {
      await login()
    }
    finally {
      setLoading(false)
    }
  }

  const userLogout = async () => {
    setLoading(true)
    try {
      await logout()
      setSelfApp(null)
    }
    finally {
      setLoading(false)
    }
  }

  const _provider = async () => {
    if(!user) throw Unauthenticated;

    const provider = await wallets[0].getEthereumProvider()
    return createWalletClient({
      account: wallets[0].address as Hex,
      chain: CHAIN,
      transport: custom(provider)
    })
  }

  const _client = () => {
    if(!user) throw Unauthenticated;

    return createPublicClient({
      chain: CHAIN,
      transport: http()
    })
  }


  const getUserVerified = async () => {
    setVerifiedLoading(true)
    try {
      const res = await _client().readContract({
        address: process.env.NEXT_PUBLIC_DAILY_CLAIM_ADDRESS as Address,
        abi: SelfDailyRewardABI,
        functionName: "isVerified",
        args: [user?.wallet?.address]
      })

      setVerified(res as boolean)
      console.log(verified)
    }
    finally {
      setVerifiedLoading(false)
    }
  }

  const getWaitTime = async () => {
    const res = await _client().readContract({
      address: process.env.NEXT_PUBLIC_DAILY_CLAIM_ADDRESS as Address,
      abi: SelfDailyRewardABI,
      functionName: "nextClaim",
      args: [user?.wallet?.address]
    })

    setWaitTime(res as bigint)
  }

  const getDripBalance = async () => {
    const res = await _client().readContract({
      address: process.env.NEXT_PUBLIC_DRIP_TOKEN_ADDRESS as Address,
      abi: DRIPv1ABI,
      functionName: "balanceOf",
      args: [user?.wallet?.address]
    })

    setDripBalance(res as bigint)
  }

  const getStreak = async () => {
    const res = await _client().readContract({
      address: process.env.NEXT_PUBLIC_DAILY_CLAIM_ADDRESS as Address,
      abi: SelfDailyRewardABI,
      functionName: "streak",
      args: [user?.wallet?.address]
    })

    setStreak(res as bigint)
  }

  const claim = async () => {
    const data = encodeFunctionData({
        abi: SelfDailyRewardABI,
        functionName: "claim"
      })

    const provider = await _provider();

    const result = await provider.sendTransaction({
      to: process.env.NEXT_PUBLIC_DAILY_CLAIM_ADDRESS as Address,
      data,
    })
  }

  const _verify = async (proof: SelfProof) => {
    const attestationId = toHex(proof.attestationId, { size: 32 })
    const version = toHex(32, { size: 32 })

    const encodedProof = encodeAbiParameters(
      [
        {
          name: "a",
          type: "uint256[2]"
        },
        {
          name: "b",
          type: "uint256[2][2]"
        },
        {
          name: "c",
          type: "uint256[2]"
        },
        {
          name: "pubSignals",
          type: "uint256[]"
        },



      ],
      [
        [
          BigInt(proof.proof.a[0]),
          BigInt(proof.proof.a[1])
        ],
        [
          [
            BigInt(proof.proof.b[0][0]),
            BigInt(proof.proof.b[0][1]),
          ],
          [
            BigInt(proof.proof.b[1][0]),
            BigInt(proof.proof.b[1][1]),
          ]
        ],
        [
          BigInt(proof.proof.c[0]),
          BigInt(proof.proof.c[1])
        ],
        proof.publicSignals.map((p) => BigInt(p))
      ]
    )

    const proofData = encodePacked(["bytes32", "bytes32", "bytes"], [attestationId, version, encodedProof]);

    try {
      const res = await simulateContract(_client(), {
        address: process.env.NEXT_PUBLIC_DAILY_CLAIM_ADDRESS as Address,
        abi: SelfDailyRewardABI,
        functionName: "verifySelfProof",
        args: [proofData, proof.userContextData]
      })

      console.log(res)
    } catch (err){
      console.log(err)
      // if (err instanceof ContractFunctionExecutionError) {
      //   const lowLevelError = err.walk();
      //   const revertData = err.data; // this is the raw hex data

      //   if (revertData) {
      //     const decodedError = decodeErrorResult({
      //       abi: SelfDailyRewardABI, // The ABI containing the custom error definition
      //       data: revertData,
      //     });
      //     console.log("Decoded error:", decodedError.errorName, decodedError.args);
      //   }
      // }
    }

    // const data = encodeFunctionData({
    //     abi: SelfDailyRewardABI,
    //     functionName: "verifySelfProof",
    //     args: [proofData, proof.userContextData]
    //   })

    // const provider = await _provider();

    // const res = await provider.sendTransaction({
    //   to: process.env.NEXT_PUBLIC_DAILY_CLAIM_ADDRESS as Address,
    //   data,
    // })

    console.log(res)

    await getUserVerified();
  }

  const verificationCallback = async () => {
    const res = await fetch("/api/callback?address=" + user?.wallet?.address)
    const data = await res.json()

    await _verify(data as SelfProof)
  }



  return (
    <div className="flex flex-col min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <Dialog className="flex flex-col h-[60vh] w-[80vw] md:h-[60vh] md:w-[50vw] m-[10vw] md:m-[25vw] mt-[15vh] md:mt-[15vh] bg-current opacity-75 border border-gray-600 rounded-3xl" open={verifyModalOpen} handler={() => setVerifyModalOpen(!verifyModalOpen)}>
        <DialogHeader>
          <div
           className="flex h-[10vh] m-auto flex-col justify-center items-center text-white font-bold text-3xl"
          >
            Verify with Self
          </div>
        </DialogHeader>
        <DialogBody>
          <div
           className="flex h-[45vh] m-auto flex-col justify-center items-center text-white font-bold text-3xl"
          >
            { selfApp ? (
                <SelfQRcodeWrapper
                  selfApp={selfApp}
                  onSuccess={verificationCallback}
                  onError={(e) => {
                    setVerificationError(e.reason)
                  }}
                  size={250}
                />
              )
              :
              (
                <div>
                  <p>Loading QR Code...</p>
                </div>
              )
            }
          </div>
        </DialogBody>
        <DialogFooter>
          <div
           className="flex h-[5vh] m-auto flex-col justify-center items-center text-gray-500 text-xs"
          >
            Learn more
          </div>
        </DialogFooter>
      </Dialog>
      <div className="fixed w-[100%] top-0 text-right p-8">
        {
          status === "loading" ?
          <button className="bg-[#F4C430] cursor-pointer w-30 h-10 border-bottom inline-flex items-center justify-center transition-duration-300 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-30 disabled:pointer-events-none ring-offset-background rounded-3xl bg-primary text-primary-foreground hover:opacity-90 border border-transparent text-sm font-semibold leading-tight">
            <Spinner className="h-5 inline-flex items-center justify-center" color="gray" />
          </button>
          : status === "unauthenticated"  ?
          <button
            onClick={userLogin}
            className="bg-[#F4C430] gap-2 cursor-pointer w-30 h-10 text-zinc-50 dark:text-black border-bottom inline-flex items-center justify-center transition-duration-300 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-30 disabled:pointer-events-none ring-offset-background rounded-3xl bg-primary text-primary-foreground hover:opacity-90 border border-transparent text-sm font-semibold leading-tight">
            Connect
            <EnterIcon className="stroke-current stroke-1 h-3" />
          </button>
          :
          <button
          onClick={userLogout}
          className="bg-[#F4C430] gap-2 cursor-pointer w-30 h-10 text-zinc-50 dark:text-black border-bottom inline-flex items-center justify-center transition-duration-300 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-30 disabled:pointer-events-none ring-offset-background rounded-3xl bg-primary text-primary-foreground hover:opacity-90 border border-transparent text-sm font-semibold leading-tight">
            {user?.wallet?.address.slice(0, 6)}...
            <ExitIcon className="stroke-current stroke-1 h-3" />
          </button>

        }
      </div>
      <div className="flex h-[80vh] items-center justify-center pt-[10vh]">
        <img src="/drip_text_logo.png" className="md:w-[50%] w-[80%] m-auto" />
      </div>
      <div className="w-[100vw] h-[20vh] t-[85vh] m-auto text-center">
        { status == "authenticated" ? <> { verified ? <>
            <button
              onClick={() => {}}
              className="bg-[#F4C430] gap-1 cursor-pointer w-30 h-10 text-zinc-50 dark:text-black border-bottom inline-flex items-center justify-center transition-duration-300 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-30 disabled:pointer-events-none ring-offset-background rounded-3xl bg-primary text-primary-foreground hover:opacity-90 border border-transparent text-sm font-semibold leading-tight">
                Get $DRIP
                <OpacityIcon className="stroke-current stroke-1 h-5" />
            </button>
          </>
          : <>
          <button
            onClick={() => setVerifyModalOpen(!verifyModalOpen)}
            className="bg-[#F4C430] gap-1 cursor-pointer w-30 h-10 text-zinc-50 dark:text-black border-bottom inline-flex items-center justify-center transition-duration-300 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-30 disabled:pointer-events-none ring-offset-background rounded-3xl bg-primary text-primary-foreground hover:opacity-90 border border-transparent text-sm font-semibold leading-tight">
              Verify
              <CheckCircledIcon className="stroke-current stroke-1 h-5" />
          </button>
          </>
        } </> : (status == "loading" || verifiedLoading) && user ?
          <button
            onClick={() => {}}
            className="bg-[#F4C430] gap-1 cursor-pointer w-30 h-10 text-zinc-50 dark:text-black border-bottom inline-flex items-center justify-center transition-duration-300 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-30 disabled:pointer-events-none ring-offset-background rounded-3xl bg-primary text-primary-foreground hover:opacity-90 border border-transparent text-sm font-semibold leading-tight">
            <Spinner className="h-5 inline-flex items-center justify-center" color="gray" />
          </button>
          :
          <></>
        }
      </div>
    </div>
  );
}
