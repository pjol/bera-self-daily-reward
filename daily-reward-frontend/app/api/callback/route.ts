import { NextRequest, NextResponse } from "next/server";
import { usePrivy } from "@privy-io/react-auth"

const proofs = {}

interface requestData {
  userContextData: string;
}

export async function POST(request: NextRequest) {
  const data: requestData = await request.json()

  console.log("DATA")
  console.log(data)
  console.log("0x" + data.userContextData.slice(data.userContextData.length - 40, data.userContextData.length))

  return NextResponse.json({ status: "success", result: true })
}

export async function GET(request: NextRequest) {

}