import { NextRequest, NextResponse } from "next/server"
import { profilePictureCache } from "@/lib/cache/profile-picture-cache"
import { FACEBOOK_GRAPH_API_URL } from "@/lib/constants/facebook"

/**
 * API Route để fetch Facebook profile picture với server-side caching
 * 
 * Benefits:
 * - Server-side caching giảm calls đến Facebook API
 * - Centralized error handling
 * - Rate limiting có thể thêm ở đây
 * - Không expose access token nhiều lần ở client
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const psid = searchParams.get("psid")
    const accessToken = searchParams.get("accessToken")

    if (!psid || !accessToken) {
      return NextResponse.json(
        { error: "Missing psid or accessToken" },
        { status: 400 }
      )
    }

    // Check cache first
    const cachedUrl = profilePictureCache.get(psid)
    
    if (cachedUrl) {
      return NextResponse.json(
        { profilePictureUrl: cachedUrl, cached: true },
        {
          headers: {
            "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=43200",
          },
        }
      )
    }

    // Fetch from Facebook API
    const url = `${FACEBOOK_GRAPH_API_URL}/${psid}?fields=profile_pic&access_token=${accessToken}`
    const response = await fetch(url)

    if (!response.ok) {
      // Return placeholder on error instead of failing
      return NextResponse.json(
        { profilePictureUrl: null, error: response.statusText },
        { status: 200 } // Return 200 to not break UI
      )
    }

    const data = await response.json()
    const profilePictureUrl = data.profile_pic || null

    // Cache the result
    if (profilePictureUrl) {
      profilePictureCache.set(psid, profilePictureUrl)
    }

    return NextResponse.json(
      { profilePictureUrl, cached: false },
      {
        headers: {
          "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=43200",
        },
      }
    )
  } catch (error: any) {
    console.error("[ProfilePictureAPI] Error:", error.message)
    
    // Return null instead of error to not break UI
    return NextResponse.json(
      { profilePictureUrl: null, error: error.message },
      { status: 200 }
    )
  }
}

