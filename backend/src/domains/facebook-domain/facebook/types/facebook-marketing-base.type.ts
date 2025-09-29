import { BidStrategy } from "./enums/facebook-bid-strategy.enum";
import { EffectiveStatus } from "./enums/facebook-effective-status.enum";
import { FacebookInsight } from "./facebook-insight.type";
import { FacebookResponse } from "./facebook-response.type";

/**
 * Interface cơ bản cho mọi entity (Campaign, Adset)
 * Dùng generic StatusT để mỗi entity có thể định nghĩa status riêng.
 */
export interface FacebookMarketingBase<StatusT extends string = string> {
  /** ID Facebook cấp cho entity */
  id: string;

  /** ID tài khoản quảng cáo chứa entity */
  account_id?: string;

  /** Tên entity (chiến dịch hoặc adset) */
  name: string;

  /** Trạng thái do người dùng set (ACTIVE/PAUSED/...) */
  status?: StatusT;

  /** Trạng thái thực tế do Facebook tính toán */
  effective_status?: EffectiveStatus | null;

  /** Chiến lược đấu giá (nếu có) */
  bid_strategy?: BidStrategy | null;

  /** Ngân sách ngày (đơn vị: cent, dạng string) */
  daily_budget?: string | null;

  /** Ngân sách trọn đời (cent, string) */
  lifetime_budget?: string | null;

  /** Ngân sách còn lại (chỉ đọc, Facebook trả về) */
  budget_remaining?: string | null;

  /** Ngày bắt đầu chạy (ISO 8601) */
  start_time?: string | null;

  /** Ngày tạo entity */
  created_time?: string;

  /** Ngày cập nhật gần nhất */
  updated_time?: string;

  /**
   * Giá thầu tối đa (nếu có), đơn vị cent
   * (string dạng số, ví dụ "200" = $2.00)
   */
  bid_amount?: string | null;

  /** Insights trả về từ API nếu có gọi kèm */
  insights?: FacebookResponse<FacebookInsight>;

  /** Cho phép mở rộng thêm field tuỳ phiên bản API */
  [key: string]: unknown;
}
