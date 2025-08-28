import { ColumnDef } from "../entities/column.entity";
import { TableConfig } from "../entities/table-config.entity";

export type TableConfigWithColumnMetas = TableConfig & {
  columnMetas: ColumnDef[];
};
