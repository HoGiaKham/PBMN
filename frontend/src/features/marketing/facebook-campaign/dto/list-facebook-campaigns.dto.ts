
/**
 * DTO cho Next.js: tham số query để gọi API GET /facebook/campaigns
 * - Mapping từ BE ListFacebookCampaignsDto nhưng loại bỏ decorator
 */
export interface ListFacebookCampaignsDto {
  /** ID tài khoản quảng cáo Facebook lưu trong hệ thống nội bộ */
  internalAccountId?: number | null;

  /** ID tài khoản quảng cáo Facebook (thường dạng act_1234567890) */
  accountId?: string | null;

  /** Danh sách fields sẽ được lấy ở Backend */
  fields?: string | null;

  /** Giới hạn số lượng campaign trả về */
  limit?: number;

  /** Cursor paging: lấy dữ liệu từ sau cursor này */
  after?: string;

  /** Cursor paging: lấy dữ liệu từ trước cursor này */
  before?: string;

  /** Từ khóa tìm kiếm theo tên campaign (filter phía BE) */
  search?: string;
}
