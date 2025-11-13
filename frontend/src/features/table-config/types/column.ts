import { ColumnGroupCode, ColumnFormat, DataSource } from "@/lib/shared/enums"

export interface ColumnGroup {
  id: string
  code: ColumnGroupCode
  name: string
  sortOrder: number
  createdAt: string // ISO
  updatedAt: string // ISO
  columns?: ColumnDef[] // có khi gọi /metadata?withColumns=true
}

export const COLUMN_FORMAT_LABELS: Record<ColumnFormat, string> = {
  [ColumnFormat.TEXT]: "Văn bản",
  [ColumnFormat.NUMBER]: "Số",
  [ColumnFormat.MONEY]: "Tiền tệ",
  [ColumnFormat.PERCENT]: "Phần trăm",
  [ColumnFormat.DATE]: "Ngày",
  [ColumnFormat.ENUM]: "Liệt kê",
}

export const DATA_SOURCE_OPTIONS = [
  { value: DataSource.CAMPAIGNS, label: "Chiến dịch" },
  { value: DataSource.ADSETS, label: "Nhóm quảng cáo" },
  { value: DataSource.ADS, label: "Quảng cáo" },
  { value: DataSource.INSIGHTS, label: "Chỉ số (insights)" },
  { value: DataSource.INSIGHTS_ACTIONS, label: "Chỉ số (actions)" },
]

export interface ColumnDef {
  id: string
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
  createdAt: string // ISO
  updatedAt: string // ISO
}

/**
 * Option tiện render: mỗi cột kèm thông tin group
 */
export type ColumnOption = {
  id: string
  key: string
  label: string
  groupCode: ColumnGroupCode
  groupName: string
  defaultVisible: boolean
  defaultWidth: number
}
