"use client"

import { usePrivy } from "@privy-io/react-auth";
import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogBody, DialogFooter, DialogHeader, Spinner } from "@material-tailwind/react";
import { CheckCircledIcon, EnterIcon, ExitIcon, OpacityIcon } from "@radix-ui/react-icons";
import { SelfApp, SelfAppBuilder, SelfQRcodeWrapper } from "@selfxyz/qrcode"

type PrivyStatus = "loading" | "authenticated" | "unauthenticated"

export default function Home() {
  const { login, logout, user, ready, authenticated } = usePrivy();
  const [loading, setLoading] = useState<boolean>(false);
  const [verified, setVerified] = useState<boolean>(false);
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
      disclosures: {}
    }).build()
    setSelfApp(app)

  }, [user])

  const userLogin = async () => {
    setLoading(true)
    try {
      await login()
      await getUserVerified()
    }
    finally {
      setLoading(false)
    }
  }

  const userLogout = async () => {
    setLoading(true)
    try {
      await logout()
      setVerified(false)
      setSelfApp(null)
    }
    finally {
      setLoading(false)
    }
  }

  const getUserVerified = async () => {

  }

  const getWaitTime = async () => {

  }

  const getDripBalance = () => {

  }

  const getStreak = () => {

  }

  const verificationCallback = async (data: unknown) => {
    console.log("DATA")
    console.log(data)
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
        } </> : status == "loading" ?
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
