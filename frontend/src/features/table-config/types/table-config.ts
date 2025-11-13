import { TableConfigScope, TableConfigSource } from "@/lib/shared/enums"

export interface TableConfigColumn {
  columnId: string
  orderIndex: number // vị trí trong UI
}

export interface TableConfig {
  id: string
  name: string
  ownerId?: string | null
  scope: TableConfigScope
  source: TableConfigSource
  columns: TableConfigColumn[]
  createdAt: Date // ISO
  updatedAt: Date // ISO
}
