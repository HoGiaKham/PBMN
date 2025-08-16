
/**
 * DTO cho Next.js: tham số query để gọi API GET /facebook/adsets
 * - Mapping từ BE ListFacebookAdsetsDto nhưng loại bỏ decorator
 */
export interface ListFacebookAdsetsDto {
  /** ID tài khoản quảng cáo Facebook lưu trong hệ thống nội bộ */
  internalAccountId?: number | null;

  /** ID tài khoản quảng cáo Facebook (thường dạng act_1234567890) */
  accountId?: string | null;

  /** (Tuỳ chọn) Lọc theo campaign chứa adset */
  campaignId?: string | null;

  /** Danh sách fields sẽ được lấy ở Backend */
  fields?: string | null;

  /** Giới hạn số lượng adset trả về */
  limit?: number;

  /** Cursor paging: lấy dữ liệu từ sau cursor này */
  after?: string;

  /** Cursor paging: lấy dữ liệu từ trước cursor này */
  before?: string;

  /** Từ khoá tìm theo tên adset (filter phía BE) */
  search?: string;
}
