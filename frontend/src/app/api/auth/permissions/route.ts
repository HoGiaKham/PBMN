import { NextRequest, NextResponse } from "next/server"

/**
 * API Route để middleware lấy permissions từ backend
 * Route này được gọi internal bởi middleware
 */
export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("auth_token")?.value
    if (!token) {
      return NextResponse.json({ permissions: [] }, { status: 200 })
    }

    // Get API_BASE_URL from environment variable
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || process.env.API_BASE_URL || "http://localhost:3001"
    
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      method: "GET",
      headers: {
        Cookie: `auth_token=${token}`,
        "Content-Type": "application/json",
      },
      credentials: "include",
    })

    if (!response.ok) {
      return NextResponse.json({ permissions: [] }, { status: 200 })
    }

    const user = await response.json()
    const permissions = user.permissions || []

    return NextResponse.json({ permissions })
  } catch (error) {
    console.error("Error fetching permissions:", error)
    return NextResponse.json({ permissions: [] }, { status: 200 })
  }
}

