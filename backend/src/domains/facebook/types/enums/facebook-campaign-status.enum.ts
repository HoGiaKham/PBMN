/**
 * Trạng thái Campaign do người dùng thiết lập
 * - ACTIVE: Chiến dịch đang chạy
 * - PAUSED: Tạm dừng
 * - DELETED: Đã xoá
 * - ARCHIVED: Lưu trữ
 */
export enum CampaignStatus {
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  DELETED = 'DELETED',
  ARCHIVED = 'ARCHIVED',
}
