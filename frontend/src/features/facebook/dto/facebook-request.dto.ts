export interface FacebookRequestDto {
  /** ID tài khoản Facebook trong hệ thống nội bộ */
  internalAccountId?: number;

  /** ID kênh quảng cáo Facebook trong hệ thống nội bộ */
  internalAdChannelId?: number;

  /** ID tài khoản quảng cáo Facebook (ví dụ: act_1234567890) */
  accountId?: string;

  /** ID trang Facebook trong hệ thống nội bộ */
  internalPageId?: number;

  /** ID trang Facebook (ví dụ: 1234567890) */
  pageId?: string;

  /** Danh sách các field cần lấy từ Backend (ngăn cách bằng dấu phẩy) */
  fields?: string;

  /** Số lượng campaign tối đa trả về */
  limit?: number;

  /** Cursor paging: lấy dữ liệu bắt đầu từ sau cursor này */
  after?: string;

  /** Cursor paging: lấy dữ liệu bắt đầu từ trước cursor này */
  before?: string;

  /** Từ khóa tìm kiếm campaign theo tên (lọc tại Backend) */
  search?: string;

  /** Facebook Access Token */
  accessToken?: string;
}
