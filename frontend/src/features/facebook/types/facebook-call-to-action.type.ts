import { FacebookCallToActionType } from "./enums"

/** Value của CTA (link bắt buộc; các field khác tuỳ chọn) */
export interface FacebookCallToActionValue {
  link?: string
  app_link?: string
  app_destination?: string
  link_caption?: string
  link_description?: string
}

/** Cấu trúc CTA chung dùng cho video_data/link_data */
export interface FacebookCallToAction {
  type: FacebookCallToActionType
  value?: FacebookCallToActionValue
}
