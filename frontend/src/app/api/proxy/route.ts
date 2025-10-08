// /app/api/proxy/route.ts
import { NextResponse } from "next/server"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const targetUrl = searchParams.get("url")
  if (!targetUrl) {
    return NextResponse.json({ error: "Missing url" }, { status: 400 })
  }

  const res = await fetch(targetUrl)
  if (!res.ok) {
    return NextResponse.json({ error: "Failed to fetch target" }, { status: res.status })
  }

  const headers = new Headers(res.headers)
  headers.set("Access-Control-Allow-Origin", "*")
  headers.delete("content-encoding") // tránh lỗi decode

  const buffer = await res.arrayBuffer()

  return new Response(buffer, {
    status: 200,
    headers,
  })
}
