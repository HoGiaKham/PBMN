import { ColumnFormat, DataSource } from "../types"

export interface FilterColumnRequestDto {
  page?: number
  limit?: number
  key?: string
  label?: string
  groupId?: string
  format?: ColumnFormat
  source?: DataSource
  enable?: boolean
  enableWorkflow?: boolean
}
