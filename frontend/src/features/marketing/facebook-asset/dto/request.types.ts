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

export type ListFacebookPostsParams = {
  internalAccountId: number
  pageId: string
  fields?: string[] | string
  limit?: number
  after?: string
  before?: string
  source?: 'posts' | 'published_posts' | 'promotable_posts' | 'scheduled_posts'
  search?: string // filter client-side theo message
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
  internalAccountId: number
  accountId: string // act_...
  url: string // URL public trả về từ upload nội bộ
  kind?: 'image' | 'video' // nếu không truyền, bạn có thể suy luận từ file.type
  title?: string // optional (video)
  description?: string // optional (video)
}
