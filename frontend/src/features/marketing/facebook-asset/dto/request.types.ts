import type { FacebookRequestDto } from "@/features/facebook/dto"

export interface ListFacebookPostsDto extends FacebookRequestDto {
  source?: "posts" | "published_posts" | "promotable_posts" | "scheduled_posts"
}

export interface FacebookUploadAssetDto {
  /** ID tài khoản quảng cáo trong hệ thống nội bộ */
  accountId: string

  /** ID kênh quảng cáo trong hệ thống nội bộ */
  adChannelId: string

  /** ID tài khoản quảng cáo Facebook (ví dụ: act_1234567890) */
  providerAdChannelId: string

  /** URL public trả về từ upload nội bộ */
  url: string

  /** Loại asset (nếu không truyền, có thể suy luận từ file.type) */
  kind?: "image" | "video"

  /** Tiêu đề (chỉ áp dụng cho video) */
  title?: string

  /** Mô tả (chỉ áp dụng cho video) */
  description?: string
}
