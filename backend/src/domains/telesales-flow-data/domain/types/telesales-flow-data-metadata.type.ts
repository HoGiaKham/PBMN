/**
 * Metadata type cho TelesalesFlowData
 * Metadata có thể chứa các thông tin bổ sung tùy theo type
 */
export interface TelesalesFlowDataMetadata {
  /**
   * Link của trang (chỉ dùng cho type ladi-page)
   */
  link?: string;

  /**
   * Các thông tin khác tùy theo type
   */
  [key: string]: any;
}

