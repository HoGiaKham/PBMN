import { ColumnGroupCodeEnum, ColumnFormatEnum, DataSourceEnum } from "@/lib/shared/enums"

export interface ColumnGroup {
  id: string
  code: ColumnGroupCodeEnum
  name: string
  sortOrder: number
  createdAt: string // ISO
  updatedAt: string // ISO
  columns?: ColumnDef[] // có khi gọi /metadata?withColumns=true
}

export interface ColumnDef {
  id: string
  key: string // ví dụ: impressions, amount_spent
  label: string
  description?: string | null
  format: ColumnFormatEnum
  sources: DataSourceEnum[]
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
  groupCode: ColumnGroupCodeEnum
  groupName: string
  defaultVisible: boolean
  defaultWidth: number
}
