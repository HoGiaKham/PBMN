export interface FacebookRequestDto {
  /** ID tài khoản quảng cáo Facebook lưu trong hệ thống nội bộ */
  internalAccountId?: number

  /** ID tài khoản quảng cáo Facebook (thường dạng act_1234567890) */
  accountId?: string

  /** ID tài khoản quảng cáo Facebook (thường dạng act_1234567890) */
  internalPageId?: number

  /** ID tài khoản quảng cáo Facebook (thường dạng act_1234567890) */
  pageId?: string

  /** Danh sách fields sẽ được lấy ở Backend */
  fields?: string

  /** Giới hạn số lượng campaign trả về */
  limit?: number

  /** Cursor paging: lấy dữ liệu từ sau cursor này */
  after?: string

  /** Cursor paging: lấy dữ liệu từ trước cursor này */
  before?: string

  /** Từ khóa tìm kiếm theo tên campaign (filter phía BE) */
  search?: string

  /** Từ khóa tìm kiếm theo tên campaign (filter phía BE) */
  accessToken?: string
}
