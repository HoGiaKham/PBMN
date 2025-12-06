// /**
//  * Tạo URL cho Facebook profile picture qua Next.js API route
//  * URL này trả về image trực tiếp (content-type: image/jpeg) - dùng trực tiếp trong <img src={url}>
//  *
//  * Flow:
//  * 1. Client dùng: <img src="/api/facebook/profile-picture?psid=xxx&accessToken=xxx" />
//  * 2. API route check cache theo psid (server-side)
//  * 3. Nếu có cache → proxy image từ cached URL → return image stream
//  * 4. Nếu không → call Facebook Graph API → cache URL → proxy image → return image stream
//  * 5. Browser cache image với Cache-Control headers (24 hours)
//  *
//  * Benefits:
//  * - Không cần fetch API để lấy URL rồi mới dùng URL đó (tránh 2 requests)
//  * - Server-side caching theo psid (shared cho tất cả users)
//  * - Browser cache tự động với HTTP headers
//  *
//  * @param psid - Page-Scoped ID của user
//  * @param accessToken - Page Access Token để gọi Facebook API
//  * @param options - Optional params: width, height (hiện tại chưa support, có thể thêm sau)
//  * @returns URL để dùng trực tiếp trong <img src={url}>
//  *
//  * @example
//  * ```tsx
//  * const url = getFacebookProfilePictureUrl(psid, accessToken)
//  * <img src={url || '/images/avatar-placeholder.png'} alt="Profile" />
//  * ```
//  */
// export function getFacebookProfilePictureUrl(
//   psid: string | undefined,
//   accessToken: string | undefined,
//   options?: {
//     width?: number
//     height?: number
//   },
// ): string | null {
//   if (!psid || !accessToken) {
//     return null
//   }

//   const params = new URLSearchParams()
//   params.append("psid", psid)
//   params.append("accessToken", accessToken)

//   // Support width/height trong tương lai nếu cần
//   if (options?.width) {
//     params.append("width", options.width.toString())
//   }
//   if (options?.height) {
//     params.append("height", options.height.toString())
//   }

//   return `/api/facebook/profile-picture?${params.toString()}`
// }
