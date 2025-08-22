/** Billing event (áp dụng ở cấp Ad Set) */
export enum BillingEvent {
  IMPRESSIONS = 'IMPRESSIONS',
  LINK_CLICKS = 'LINK_CLICKS',
  CLICKS = 'CLICKS',              // legacy, vẫn còn xuất hiện ở 1 số trường hợp
  APP_INSTALLS = 'APP_INSTALLS',
  POST_ENGAGEMENT = 'POST_ENGAGEMENT',
  PAGE_LIKES = 'PAGE_LIKES',
  VIDEO_VIEWS = 'VIDEO_VIEWS',
  THRUPLAY = 'THRUPLAY',          // video-view specialized
  OFFER_CLAIMS = 'OFFER_CLAIMS',
}

/** Nhãn hiển thị nhanh cho mọi billing_event */
export const BILLING_EVENT_LABELS: Record<BillingEvent, string> = {
  [BillingEvent.IMPRESSIONS]: 'Theo lượt hiển thị (Impressions)',
  [BillingEvent.LINK_CLICKS]: 'Theo lượt nhấp link (Link Clicks)',
  [BillingEvent.CLICKS]: 'Theo lượt nhấp (Clicks)',
  [BillingEvent.APP_INSTALLS]: 'Theo lượt cài đặt ứng dụng',
  [BillingEvent.POST_ENGAGEMENT]: 'Theo tương tác bài viết',
  [BillingEvent.PAGE_LIKES]: 'Theo lượt thích Trang',
  [BillingEvent.VIDEO_VIEWS]: 'Theo lượt xem video',
  [BillingEvent.THRUPLAY]: 'Theo ThruPlay',
  [BillingEvent.OFFER_CLAIMS]: 'Theo lượt nhận ưu đãi',
}
