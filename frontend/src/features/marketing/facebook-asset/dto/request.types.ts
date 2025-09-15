import { FacebookRequestDto } from "@/features/facebook/dto"

export type ListFacebookVideosParams = {
  internalAccountId: number
  accountId: string // act_... hoặc ID
  fields?: string[] | string // chấp nhận mảng hoặc chuỗi "a,b,c"
  limit?: number
  after?: string
  before?: string
  search?: string // filter client-side theo title/description
}

export type ListFacebookImagesParams = {
  internalAccountId: number
  accountId: string
  fields?: string[] | string
  limit?: number
  after?: string
  before?: string
  search?: string // filter client-side theo hash/url
}

export interface ListFacebookPostsDto extends FacebookRequestDto {
  source?: "posts" | "published_posts" | "promotable_posts" | "scheduled_posts"
}

export type ListFacebookCreativesParams = {
  internalAccountId: number
  accountId: string
  fields?: string[] | string
  limit?: number
  after?: string
  before?: string
  search?: string // filter client-side theo name
}

export type UploadAssetParam = {
  accountId: number
  providerAdChannelId: string // act_...
  url: string // URL public trả về từ upload nội bộ
  kind?: "image" | "video" // nếu không truyền, bạn có thể suy luận từ file.type
  title?: string // optional (video)
  description?: string // optional (video)
}
