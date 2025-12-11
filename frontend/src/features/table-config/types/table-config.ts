import { TableConfigScopeEnum, TableConfigSourceEnum } from "@/lib/shared/enums"
import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export interface TableConfigColumn {
  columnId: string
  orderIndex: number
}

export interface TableConfig extends IdentifiableEntity, TimestampedEntity {
  name: string
  ownerId?: string | null
  scope: TableConfigScopeEnum
  source: TableConfigSourceEnum
  columns: TableConfigColumn[]
}
