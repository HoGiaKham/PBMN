import { ColumnFormatEnum, DataSourceEnum } from "../types"

export interface FilterColumnRequestDto {
  page?: number
  limit?: number
  key?: string
  label?: string
  groupId?: string
  format?: ColumnFormatEnum
  source?: DataSourceEnum
  enable?: boolean
  enableWorkflow?: boolean
}
