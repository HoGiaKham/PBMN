import { NextRequest, NextResponse } from "next/server"
import { profilePictureCache } from "@/lib/cache/profile-picture-cache"
import { FACEBOOK_GRAPH_API_URL } from "@/lib/constants/facebook"
import { readFile } from "fs/promises"
import { join } from "path"

/**
 * API Route để proxy Facebook profile picture với server-side caching
 * Trả về image trực tiếp (content-type: image/jpeg) thay vì JSON
 *
 * Benefits:
 * - Server-side caching giảm calls đến Facebook API (cache theo psid)
 * - Trả về image trực tiếp, client chỉ cần dùng URL trong <img src={url}>
 * - Không cần fetch API để lấy URL rồi mới dùng URL đó (tránh 2 requests)
 * - Browser cache với Cache-Control headers
 *
 * Flow:
 * 1. Client dùng: <img src="/api/facebook/profile-picture?psid=xxx&accessToken=xxx" />
 * 2. Server check cache trước (key: psid)
 * 3. Nếu có cache → proxy image từ cached URL → return image stream
 * 4. Nếu không → call Facebook Graph API → cache URL → proxy image → return image stream
 * 5. Browser cache image với Cache-Control headers
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const psid = searchParams.get("psid")
    const accessToken = searchParams.get("accessToken")

    if (!psid || !accessToken) {
      // Return avatar placeholder on error
      const placeholderPath = join(process.cwd(), "public", "images", "avatar-placeholder.png")
      const placeholderBuffer = await readFile(placeholderPath)
      return new NextResponse(new Uint8Array(placeholderBuffer), {
        status: 400,
        headers: {
          "Content-Type": "image/png",
        },
      })
    }

    // Check cache first
    let imageUrl = profilePictureCache.get(psid)

    // If not cached, fetch from Facebook API
    if (!imageUrl) {
      const url = `${FACEBOOK_GRAPH_API_URL}/${psid}?fields=profile_pic&access_token=${accessToken}`
      const response = await fetch(url)

      if (!response.ok) {
        // Return avatar placeholder on error
        const placeholderPath = join(process.cwd(), "public", "images", "avatar-placeholder.png")
        const placeholderBuffer = await readFile(placeholderPath)
        return new NextResponse(new Uint8Array(placeholderBuffer), {
          status: 200, // Return 200 to not break UI
          headers: {
            "Content-Type": "image/png",
            "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=1800",
          },
        })
      }

      const data = await response.json()
      imageUrl = data.profile_pic || null

      // Cache the URL
      if (imageUrl) {
        profilePictureCache.set(psid, imageUrl)
      } else {
        // Return avatar placeholder if no URL
        const placeholderPath = join(process.cwd(), "public", "images", "avatar-placeholder.png")
        const placeholderBuffer = await readFile(placeholderPath)
        return new NextResponse(new Uint8Array(placeholderBuffer), {
          status: 200,
          headers: {
            "Content-Type": "image/png",
            "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=1800",
          },
        })
      }
    }

    // Proxy image from cached URL
    const imageResponse = await fetch(imageUrl)

    if (!imageResponse.ok) {
      // Return avatar placeholder on error
      const placeholderPath = join(process.cwd(), "public", "images", "avatar-placeholder.png")
      const placeholderBuffer = await readFile(placeholderPath)
      return new NextResponse(new Uint8Array(placeholderBuffer), {
        status: 200,
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=1800",
        },
      })
    }

    // Get image buffer
    const imageBuffer = await imageResponse.arrayBuffer()
    const contentType = imageResponse.headers.get("content-type") || "image/jpeg"

    // Return image directly
    return new NextResponse(imageBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=43200", // 24 hours
      },
    })
  } catch (error: any) {
    console.error("[ProfilePictureAPI] Error:", error.message)

    // Return avatar placeholder on error
    try {
      const placeholderPath = join(process.cwd(), "public", "images", "avatar-placeholder.png")
      const placeholderBuffer = await readFile(placeholderPath)
      return new NextResponse(new Uint8Array(placeholderBuffer), {
        status: 200,
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=1800",
        },
      })
    } catch (fileError) {
      // Fallback nếu không đọc được file placeholder
      console.error("[ProfilePictureAPI] Failed to read placeholder:", fileError)
      return new NextResponse(null, { status: 500 })
    }
  }
}
