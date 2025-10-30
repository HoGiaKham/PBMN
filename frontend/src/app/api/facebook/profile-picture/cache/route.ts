import { NextRequest, NextResponse } from "next/server"
import { profilePictureCache } from "@/lib/cache/profile-picture-cache"

/**
 * API Route để quản lý cache
 * 
 * DELETE /api/facebook/profile-picture/cache - Clear toàn bộ cache
 * DELETE /api/facebook/profile-picture/cache?psid=xxx - Clear cache của một PSID
 */
export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const psid = searchParams.get("psid")

    if (psid) {
      const deleted = profilePictureCache.delete(psid)
      return NextResponse.json({
        message: `Cache cleared for PSID: ${psid}`,
        deleted,
      })
    }

    profilePictureCache.clear()
    return NextResponse.json({
      message: "All profile picture cache cleared",
      cleared: true,
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}

/**
 * GET endpoint để xem cache stats
 */
export async function GET() {
  try {
    const stats = profilePictureCache.getStats()
    return NextResponse.json({
      ...stats,
      cacheDurationHours: stats.cacheDuration / (1000 * 60 * 60),
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}

