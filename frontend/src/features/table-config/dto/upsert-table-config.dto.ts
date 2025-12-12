import type { TableConfigColumn } from "../types"
import { TableConfigScopeEnum, TableConfigSourceEnum } from "../types"

export interface UpsertTableConfigDto {
  name: string
  ownerId?: string | null
  source: TableConfigSourceEnum
  scope: TableConfigScopeEnum
  columns: TableConfigColumn[]
}
