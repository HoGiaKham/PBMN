import { TableConfigColumn, TableConfigScope, TableConfigSource } from "../types"

export interface UpsertTableConfigDto {
  name: string
  ownerId?: string | null
  source: TableConfigSource
  scope: TableConfigScope
  columns: TableConfigColumn[]
}
