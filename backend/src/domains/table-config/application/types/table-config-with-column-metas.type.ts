import { ColumnDef } from "../../domain/entities/column.entity";
import { TableConfig } from "../../domain/entities/table-config.entity";

export type TableConfigWithColumnMetas = TableConfig & {
  columnMetas: ColumnDef[];
};
