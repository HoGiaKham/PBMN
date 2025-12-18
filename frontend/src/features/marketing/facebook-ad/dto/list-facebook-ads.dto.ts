/**
 * DTO cho Next.js: tham số query để gọi API GET /facebook/ads
 * - Mapping từ BE ListFacebookAdsDto nhưng loại bỏ decorator
 */
export interface ListFacebookAdsDto {
  /** ID tài khoản quảng cáo Facebook lưu trong hệ thống nội bộ */
  internalAccountId?: string | null

  /** ID tài khoản quảng cáo Facebook (thường dạng act_1234567890) */
  accountId?: string | null

  /** (Tuỳ chọn) Lọc theo campaign chứa ads */
  campaignId?: string | null

  /** (Tuỳ chọn) Lọc theo adset chứa ads */
  adsetId?: string | null

  /** Danh sách fields sẽ được lấy ở Backend */
  fields?: string | null

  /** Giới hạn số lượng ads trả về */
  limit?: number

  /** Cursor paging: lấy dữ liệu từ sau cursor này */
  after?: string

  /** Cursor paging: lấy dữ liệu từ trước cursor này */
  before?: string

  /** Từ khoá tìm theo tên ad (filter phía BE) */
  search?: string

  /** Filter theo status (ACTIVE, PAUSED, DELETED, ARCHIVED) */
  status?: string

  /** Filter theo effective_status */
  effective_status?: string
}
