/**
 * Facebook thường trả số dưới dạng string
 * (ví dụ: "1234" thay vì 1234, hoặc "12.34" thay vì 12.34).
 * Dùng type alias để code rõ ràng hơn.
 */
export type NumericString = string

/**
 * Một cặp action/value chung cho rất nhiều field của insights
 * (ví dụ: actions, cost_per_action_type, action_values...)
 */
export interface FacebookActionStat {
  /** Loại hành động
   *  Ví dụ:
   *   - 'purchase' (mua hàng)
   *   - 'link_click' (click link)
   *   - 'onsite_conversion.lead' (form lead)
   */
  action_type: string

  /** Giá trị (dưới dạng chuỗi số)
   *  Có thể đại diện cho:
   *   - số lượng (count)
   *   - chi phí (cost)
   *   - doanh thu (value)
   *   - ROAS (return on ad spend)
   */
  value: NumericString
}

/**
 * Bản ghi Insights (Facebook trả về một mảng record)
 * - Mỗi phần tử là một "row" tương ứng với level/time_range/breakdown
 * - Level có thể là: account | campaign | adset | ad
 * - Breakdown có thể là: theo device, age, gender, country...
 */
export interface FacebookInsight {
  // ---- context/keys theo level (ID + name)
  account_id?: string
  account_name?: string
  campaign_id?: string
  campaign_name?: string
  adset_id?: string
  adset_name?: string
  ad_id?: string
  ad_name?: string

  // ---- khoảng thời gian (thường kèm trong request)
  /** Ngày bắt đầu (YYYY-MM-DD) */
  date_start?: string
  /** Ngày kết thúc (YYYY-MM-DD) */
  date_stop?: string

  // ---- chỉ số về phân phối & traffic
  /** Số người tiếp cận được (unique reach) */
  reach?: NumericString
  /** Số lần hiển thị */
  impressions?: NumericString
  /** Tần suất trung bình (impressions / reach) */
  frequency?: NumericString
  /** Tổng số click */
  clicks?: NumericString
  /** Số click unique */
  unique_clicks?: NumericString
  /** CTR (%) */
  ctr?: NumericString
  /** CPC (cost per click) */
  cpc?: NumericString
  /** CPM (cost per 1000 impressions) */
  cpm?: NumericString
  /** CPP (cost per purchase hoặc per result tuỳ setting) */
  cpp?: NumericString
  /** Chi tiêu (spend) */
  spend?: NumericString

  // ---- conversions / actions
  /** Tổng số hành động theo loại */
  actions?: FacebookActionStat[]
  /** Unique actions (theo loại) */
  unique_actions?: FacebookActionStat[]
  /** Chi phí trung bình trên mỗi hành động */
  cost_per_action_type?: FacebookActionStat[]
  /** Giá trị tiền tệ gắn với hành động (vd purchase value) */
  action_values?: FacebookActionStat[]
  /** ROAS (Return On Ad Spend) theo loại action (vd purchase) */
  purchase_roas?: FacebookActionStat[]

  // ---- video metrics (nếu request video_insights)
  /** Số video views 100% (completed views) */
  video_p100_watched_actions?: FacebookActionStat[]
  /** Thời gian xem video trung bình */
  video_avg_time_watched_actions?: FacebookActionStat[]
  /** Số video plays (tổng thể) */
  video_play_actions?: FacebookActionStat[]

  // ---- các chỉ số khác (Facebook có rất nhiều trường khác)
  // Đặt index signature để mở rộng động khi request thêm field
  [key: string]: unknown
}
