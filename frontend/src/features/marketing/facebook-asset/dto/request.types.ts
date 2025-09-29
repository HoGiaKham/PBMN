import { FacebookRequestDto } from "@/features/facebook/dto"

export interface ListFacebookPostsDto extends FacebookRequestDto {
  source?: "posts" | "published_posts" | "promotable_posts" | "scheduled_posts"
}

export type UploadAssetParam = {
  accountId: number
  providerAdChannelId: string // act_...
  url: string // URL public trả về từ upload nội bộ
  kind?: "image" | "video" // nếu không truyền, bạn có thể suy luận từ file.type
  title?: string // optional (video)
  description?: string // optional (video)
}
