import {
  TableConfigColumn,
  TableConfigScopeEnum,
  TableConfigSourceEnum,
} from "../types"

export interface UpsertTableConfigDto {
  name: string
  ownerId?: string | null
  source: TableConfigSourceEnum
  scope: TableConfigScopeEnum
  columns: TableConfigColumn[]
}
