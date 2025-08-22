
/**
 * Promoted Object — đối tượng được tối ưu hoá
 * Thường dùng cho conversion/messages/lead
 */
export interface FacebookPromotedObject {
  /** Pixel theo dõi */
  pixel_id?: string;

  /** Trang Facebook liên kết */
  page_id?: string;

  /** App ID liên kết */
  app_id?: string;

  /** Product set cho catalog sales */
  product_set_id?: string;

  /** Sự kiện custom (PURCHASE, LEAD,...) */
  custom_event_type?: string;

  /** Offline conversion dataset */
  offline_conversion_data_set_id?: string;

  [key: string]: unknown;
}