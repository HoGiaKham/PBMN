// import { NextRequest, NextResponse } from "next/server"
// import { profilePictureCache } from "@/lib/cache/profile-picture-cache"
// import { FACEBOOK_GRAPH_API_URL } from "@/lib/constants/facebook"
// import { readFile } from "fs/promises"
// import { join } from "path"

// /**
//  * Helper function để retry fetch với số lần thử tối đa
//  */
// async function fetchWithRetry(
//   url: string,
//   options: RequestInit = {},
//   maxRetries: number = 3,
//   delayMs: number = 500,
// ): Promise<Response> {
//   let lastError: Error | null = null

//   for (let attempt = 1; attempt <= maxRetries; attempt++) {
//     try {
//       const response = await fetch(url, options)
//       if (response.ok) {
//         return response
//       }
//       // Nếu response không ok, throw error để retry
//       throw new Error(`HTTP ${response.status}: ${response.statusText}`)
//     } catch (error: any) {
//       lastError = error
//       if (attempt < maxRetries) {
//         // Delay trước khi retry (exponential backoff)
//         await new Promise((resolve) => setTimeout(resolve, delayMs * attempt))
//         console.log(`[ProfilePictureAPI] Retry attempt ${attempt + 1}/${maxRetries} for ${url}`)
//       }
//     }
//   }

//   // Nếu tất cả retry đều fail, throw error cuối cùng
//   throw lastError || new Error("Failed to fetch after retries")
// }

// /**
//  * Helper function để lấy placeholder image
//  */
// async function getPlaceholderImage() {
//   const placeholderPath = join(process.cwd(), "public", "images", "avatar-placeholder.png")
//   const placeholderBuffer = await readFile(placeholderPath)
//   return new NextResponse(new Uint8Array(placeholderBuffer), {
//     status: 200,
//     headers: {
//       "Content-Type": "image/png",
//       "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=1800",
//     },
//   })
// }

// /**
//  * API Route để proxy Facebook profile picture với server-side caching
//  * Trả về image trực tiếp (content-type: image/jpeg) thay vì JSON
//  *
//  * Benefits:
//  * - Server-side caching giảm calls đến Facebook API (cache theo psid)
//  * - Trả về image trực tiếp, client chỉ cần dùng URL trong <img src={url}>
//  * - Không cần fetch API để lấy URL rồi mới dùng URL đó (tránh 2 requests)
//  * - Browser cache với Cache-Control headers
//  *
//  * Flow:
//  * 1. Client dùng: <img src="/api/facebook/profile-picture?psid=xxx&accessToken=xxx" />
//  * 2. Server check cache trước (key: psid)
//  * 3. Nếu có cache → proxy image từ cached URL → return image stream
//  * 4. Nếu không → call Facebook Graph API → cache URL → proxy image → return image stream
//  * 5. Browser cache image với Cache-Control headers
//  */
// export async function GET(request: NextRequest) {
//   try {
//     const searchParams = request.nextUrl.searchParams
//     const psid = searchParams.get("psid")
//     const accessToken = searchParams.get("accessToken")

//     if (!psid || !accessToken) {
//       // Return avatar placeholder on error
//       const placeholderPath = join(process.cwd(), "public", "images", "avatar-placeholder.png")
//       const placeholderBuffer = await readFile(placeholderPath)
//       return new NextResponse(new Uint8Array(placeholderBuffer), {
//         status: 400,
//         headers: {
//           "Content-Type": "image/png",
//         },
//       })
//     }

//     // Check cache first
//     let imageUrl = profilePictureCache.get(psid)

//     // If not cached, fetch from Facebook API với retry
//     if (!imageUrl) {
//       try {
//         const url = `${FACEBOOK_GRAPH_API_URL}/${psid}?fields=profile_pic&access_token=${accessToken}`
//         const response = await fetchWithRetry(url, {}, 3, 500)

//         const data = await response.json()
//         imageUrl = data.profile_pic || null

//         // Cache the URL
//         if (imageUrl) {
//           profilePictureCache.set(psid, imageUrl)
//         } else {
//           // Return avatar placeholder if no URL
//           return await getPlaceholderImage()
//         }
//       } catch (error: any) {
//         // Return avatar placeholder on error sau khi retry
//         console.error(
//           "[ProfilePictureAPI] Failed to fetch from Facebook API after retries:",
//           error.message,
//         )
//         return await getPlaceholderImage()
//       }
//     }

//     // Proxy image from cached URL với retry
//     try {
//       const imageResponse = await fetchWithRetry(imageUrl, {}, 3, 500)

//       // Get image buffer
//       const imageBuffer = await imageResponse.arrayBuffer()
//       const contentType = imageResponse.headers.get("content-type") || "image/jpeg"

//       // Return image directly
//       return new NextResponse(imageBuffer, {
//         status: 200,
//         headers: {
//           "Content-Type": contentType,
//           "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=43200", // 24 hours
//         },
//       })
//     } catch (error: any) {
//       // Return avatar placeholder on error sau khi retry
//       console.error("[ProfilePictureAPI] Failed to proxy image after retries:", error.message)
//       return await getPlaceholderImage()
//     }
//   } catch (error: any) {
//     console.error("[ProfilePictureAPI] Error:", error.message)

//     // Return avatar placeholder on error
//     try {
//       return await getPlaceholderImage()
//     } catch (fileError) {
//       // Fallback nếu không đọc được file placeholder
//       console.error("[ProfilePictureAPI] Failed to read placeholder:", fileError)
//       return new NextResponse(null, { status: 500 })
//     }
//   }
// }
