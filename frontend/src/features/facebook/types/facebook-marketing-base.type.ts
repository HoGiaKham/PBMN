import { BidStrategy } from './facebook-bid-strategy.type'
import { EffectiveStatus } from './facebook-effective-status.type'

/**
 * Base cho mọi entity (Campaign/Adset) ở FE.
 * Dùng generic <StatusT> để mỗi entity truyền enum status riêng.
 */
export interface FacebookMarketingBase<StatusT extends string = string> {
  /** ID Facebook cấp cho entity */
  id: string

  /** ID tài khoản quảng cáo sở hữu entity */
  account_id?: string

  /** Tên entity (campaign/adset) */
  name: string

  /** Trạng thái do người dùng set (ACTIVE/PAUSED/...) */
  status?: StatusT

  /** Trạng thái thực tế do FB tính toán */
  effective_status?: EffectiveStatus

  /** Chiến lược đấu giá (nếu có) */
  bid_strategy?: BidStrategy | null

  /** Ngân sách ngày (string cent, "1000" = $10.00) */
  daily_budget?: string | null

  /** Ngân sách trọn đời (string cent) */
  lifetime_budget?: string | null

  /** Ngân sách còn lại (read-only do FB trả về) */
  budget_remaining?: string | null

  /** Thời điểm bắt đầu chạy (ISO 8601) */
  start_time?: string | null

  /** Thời điểm tạo (ISO 8601) */
  created_time?: string

  /** Thời điểm cập nhật gần nhất (ISO 8601) */
  updated_time?: string

  /** Cho phép mở rộng tuỳ phiên API */
  [key: string]: unknown
}
