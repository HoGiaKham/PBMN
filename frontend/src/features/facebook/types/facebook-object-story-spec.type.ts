import type { FacebookCallToAction } from "./facebook-call-to-action.type"

/** Dùng cho quảng cáo video */
export interface FacebookVideoData {
  video_id?: string // ID video đã upload lên FB
  title?: string
  message?: string
  link_description?: string
  call_to_action?: FacebookCallToAction // có thể bỏ
  image_url?: string // thumbnail URL (optional)
  image_hash?: string // hoặc dùng hash
  page_welcome_message?: string
}

/** Dùng nếu chạy theo link (không bắt buộc khi đã có video_data) */
export interface FacebookLinkData {
  link: string // URL đích
  message?: string
  call_to_action?: FacebookCallToAction // có thể bỏ
  image_url?: string
  image_hash?: string
  name?: string // headline
  caption?: string
  description?: string
}

/** object_story_spec tổng */
export interface FacebookObjectStorySpec {
  page_id?: string // page chạy quảng cáo
  instagram_actor_id?: string // nếu chạy qua IG
  video_data?: FacebookVideoData // một trong hai
  link_data?: FacebookLinkData // tuỳ format/quảng cáo
}
