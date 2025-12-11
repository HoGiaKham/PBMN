import { NextRequest, NextResponse } from "next/server"
import { getUserFromToken } from "@/lib/shared/jwt-utils"
import { permissionsCache } from "@/lib/cache/permissions-cache"

/**
 * API Route để middleware lấy permissions từ backend
 * Route này được gọi internal bởi middleware
 *
 * Cache strategy:
 * - Check in-memory cache first (by user ID)
 * - If not cached, fetch from backend
 * - Cache for 5 minutes to reduce DB calls
 * - Permissions thay đổi không thường xuyên nên cache an toàn
 */
export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("auth_token")?.value
    if (!token) {
      return NextResponse.json({ permissions: [] }, { status: 200 })
    }

    // Try to get user ID from token to check cache
    const userFromToken = getUserFromToken(token)
    const userId = userFromToken?.id

    // Check cache first if we have user ID
    if (userId) {
      const cachedPermissions = permissionsCache.get(userId)
      if (cachedPermissions) {
        return NextResponse.json(
          { permissions: cachedPermissions },
          {
            status: 200,
            headers: {
              "Cache-Control": "private, max-age=300",
            },
          },
        )
      }
    }

    // Get API_BASE_URL from environment variable
    const API_BASE_URL =
      process.env.NEXT_PUBLIC_API_BASE_URL || process.env.API_BASE_URL || "http://localhost:3001"

    // Fetch permissions from backend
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

    // Cache permissions if we have user ID
    if (userId && permissions.length > 0) {
      permissionsCache.set(userId, permissions)
    }

    // Return with cache headers
    return NextResponse.json(
      { permissions },
      {
        status: 200,
        headers: {
          // Cache for 5 minutes
          "Cache-Control": "private, max-age=300, stale-while-revalidate=60",
        },
      },
    )
  } catch (error) {
    console.error("Error fetching permissions:", error)
    return NextResponse.json({ permissions: [] }, { status: 200 })
  }
}
