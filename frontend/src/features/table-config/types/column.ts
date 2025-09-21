export enum ColumnGroupCode {
  PERFORMANCE = "performance", // Hiệu quả
  COST = "cost", // Chi phí
  FUNNEL = "funnel", // Phễu hiệu quả
  PAGE_POSTS = "page_posts", // Bài viết trên trang
  MESSAGING = "messaging", // Nhắn tin
  CALLS = "calls", // Gọi điện
  MEDIA_FILES = "media_files", // File phương tiện
  CLICKS = "clicks", // Số lượt click
  AWARENESS = "awareness", // Mức độ nhận biết
  CONVERSIONS = "conversions", // Lượt chuyển đổi
  AUDIENCE_IDS = "audience_ids", // Tên & ID đối tượng
  STATUS_DATES = "status_dates", // Trạng thái & ngày
  BUDGET_OBJECTIVE_SCHEDULE = "budget_objective_schedule", // Mục tiêu ngân sách & lịch chạy
  TARGETING = "targeting", // Nhắm mục tiêu
  CREATIVE = "creative", // Nội dung quảng cáo
  TRACKING_SOURCE = "tracking_source", // Nguồn theo dõi
  OPTIMIZATION = "optimization", // Tối ưu hóa
}

export interface ColumnGroup {
  id: number
  code: ColumnGroupCode
  name: string
  sortOrder: number
  createdAt: string // ISO
  updatedAt: string // ISO
  columns?: ColumnDef[] // có khi gọi /metadata?withColumns=true
}

export enum ColumnFormat {
  TEXT = "text",
  NUMBER = "number",
  MONEY = "money",
  PERCENT = "percent",
  DATE = "date",
  ENUM = "enum",
}
export const COLUMN_FORMAT_LABELS: Record<ColumnFormat, string> = {
  [ColumnFormat.TEXT]: "Văn bản",
  [ColumnFormat.NUMBER]: "Số",
  [ColumnFormat.MONEY]: "Tiền tệ",
  [ColumnFormat.PERCENT]: "Phần trăm",
  [ColumnFormat.DATE]: "Ngày",
  [ColumnFormat.ENUM]: "Liệt kê",
}

export enum TableConfigSource {
  CAMPAIGNS = "campaigns",
  ADSETS = "adsets",
  ADS = "ads",
}

export enum DataSource {
  CAMPAIGNS = "campaigns",
  ADSETS = "adsets",
  ADS = "ads",
  INSIGHTS = "insights",
  INSIGHTS_ACTIONS = "insights.actions",
}

export const DATA_SOURCE_OPTIONS = [
  { value: DataSource.CAMPAIGNS, label: "Chiến dịch" },
  { value: DataSource.ADSETS, label: "Nhóm quảng cáo" },
  { value: DataSource.ADS, label: "Quảng cáo" },
  { value: DataSource.INSIGHTS, label: "Chỉ số (insights)" },
  { value: DataSource.INSIGHTS_ACTIONS, label: "Chỉ số (actions)" },
]

export interface ColumnDef {
  id: number
  key: string // ví dụ: impressions, amount_spent
  label: string
  description?: string | null
  format: ColumnFormat
  sources: DataSource[]
  keys?: string[] | null
  defaultWidth: number
  enable: boolean
  enableWorkflow: boolean
  group: Pick<ColumnGroup, "id" | "code" | "name">
  createdAt: Date // ISO
  updatedAt: Date // ISO
}

/**
 * Option tiện render: mỗi cột kèm thông tin group
 */
export type ColumnOption = {
  id: number
  key: string
  label: string
  groupCode: ColumnGroupCode
  groupName: string
  defaultVisible: boolean
  defaultWidth: number
}
