import { NextRequest, NextResponse } from "next/server";
import { getCacheData, setCacheData } from "@/redisCache";

interface requestData {
  userContextData: string;
}

export async function POST(request: NextRequest) {
  const data: requestData = await request.json()
  const address = "0x" + data.userContextData.slice(data.userContextData.length - 40, data.userContextData.length)

  await setCacheData(address.toLowerCase(), JSON.stringify(data))

  return NextResponse.json({ status: "success", result: true })
}

export async function GET(request: NextRequest) {
  const address = request.nextUrl.searchParams.get("address")
  if(!address) return NextResponse.json({ status: "error", result: false }, { status: 400 })

  const data = await getCacheData(address.toLowerCase())

  return NextResponse.json(JSON.parse(data || "{}"), { status: 200 })
}