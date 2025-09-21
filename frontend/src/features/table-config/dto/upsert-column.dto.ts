import { ColumnFormat, DataSource } from "../types"

export interface UpsertColumnDto {
  key: string
  label: string
  description?: string
  format: ColumnFormat
  sources: DataSource[]
  defaultWidth: number
  groupId: number
  enable: boolean
  enableWorkflow: boolean
  keys?: string[]
}
