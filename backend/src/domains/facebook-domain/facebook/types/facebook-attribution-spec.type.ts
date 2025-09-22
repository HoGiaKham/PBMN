/**
 * Attribution spec — quy định thời gian ghi nhận sự kiện
 * Ví dụ: click trong 7 ngày, view trong 1 ngày
 */
export interface AttributionSpec {
  /** Loại sự kiện: click/view */
  event_type?: "CLICK_THROUGH" | "VIEW_THROUGH";

  /** Số ngày cửa sổ attribution */
  window_days?: number;
}
