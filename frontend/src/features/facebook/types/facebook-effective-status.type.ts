/**
 * Trạng thái thực tế do Facebook xác định
 * - ACTIVE: Đang hoạt động
 * - PAUSED: Tạm dừng
 * - ARCHIVED: Đã lưu trữ
 * - DELETED: Đã xoá
 * - IN_PROCESS: Đang xử lý (ví dụ đang review)
 * - WITH_ISSUES: Có vấn đề (bị từ chối, thiếu ngân sách...)
 */
export enum EffectiveStatus {
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  ARCHIVED = 'ARCHIVED',
  DELETED = 'DELETED',
  IN_PROCESS = 'IN_PROCESS',
  WITH_ISSUES = 'WITH_ISSUES',
}
