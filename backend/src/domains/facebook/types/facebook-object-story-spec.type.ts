// Cho phép các CTA phổ biến, đồng thời mở rộng mọi string khác nếu cần
export type FacebookCallToActionType =
  | 'LEARN_MORE'
  | 'SHOP_NOW'
  | 'SIGN_UP'
  | 'CONTACT_US'
  | 'APPLY_NOW'
  | 'BOOK_NOW'
  | 'BUY_NOW'
  | 'CALL_NOW'
  | 'DOWNLOAD'
  | 'GET_OFFER'
  | 'INSTALL_MOBILE_APP'
  | (string & {});

/** Value của CTA (link bắt buộc; các field khác tuỳ chọn) */
export interface FacebookCallToActionValue {
  link: string;
  app_link?: string;
  link_caption?: string;
  link_description?: string;
}

/** Cấu trúc CTA chung dùng cho video_data/link_data */
export interface FacebookCallToAction {
  type: FacebookCallToActionType;
  value: FacebookCallToActionValue;
}

/** Dùng cho quảng cáo video */
export interface FacebookVideoData {
  video_id: string;                 // ID video đã upload lên FB
  title?: string;
  message?: string;
  call_to_action?: FacebookCallToAction;  // có thể bỏ
  image_url?: string;                      // thumbnail URL (optional)
  image_hash?: string;                     // hoặc dùng hash
}

/** Dùng nếu chạy theo link (không bắt buộc khi đã có video_data) */
export interface FacebookLinkData {
  link: string;                            // URL đích
  message?: string;
  call_to_action?: FacebookCallToAction;   // có thể bỏ
  image_url?: string;
  image_hash?: string;
  name?: string;                           // headline
  caption?: string;
  description?: string;
}

/** object_story_spec tổng */
export interface FacebookObjectStorySpec {
  page_id: string;                         // page chạy quảng cáo
  instagram_actor_id?: string;             // nếu chạy qua IG
  video_data?: FacebookVideoData;          // một trong hai
  link_data?: FacebookLinkData;            // tuỳ format/quảng cáo
  // child_attachments?: any[];            // nếu sau này dùng carousel
}
