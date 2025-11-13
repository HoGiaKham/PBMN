import { ColumnFormatEnum, DataSourceEnum } from "../types"

export interface UpsertColumnDto {
  key: string
  label: string
  description?: string
  format: ColumnFormatEnum
  sources: DataSourceEnum[]
  defaultWidth: number
  groupId: string
  enable: boolean
  enableWorkflow: boolean
  keys?: string[]
}
