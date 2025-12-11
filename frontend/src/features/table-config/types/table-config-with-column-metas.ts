import type { ColumnDef } from "./column"
import type { TableConfig } from "./table-config"

export type TableConfigWithColumnMetas = TableConfig & {
  columnMetas: ColumnDef[]
}
