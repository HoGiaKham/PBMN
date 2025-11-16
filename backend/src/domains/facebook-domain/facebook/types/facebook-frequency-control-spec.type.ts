/**
 * Frequency Control - ràng buộc tần suất hiển thị
 */
export interface FrequencyControlSpec {
  /** Sự kiện tính tần suất (thường là IMPRESSIONS) */
  event?: string;

  /** Khoảng ngày */
  interval_days?: number;

  /** Số lần tối đa trong khoảng */
  max_frequency?: number;
}
