import { ColumnFormat, DataSource } from "../types"

export interface FilterColumnRequestDto {
  page?: number
  limit?: number
  key?: string
  label?: string
  groupId?: number
  format?: ColumnFormat
  source?: DataSource
  enable?: boolean
  enableWorkflow?: boolean
}
