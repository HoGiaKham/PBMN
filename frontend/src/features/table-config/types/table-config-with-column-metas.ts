 
import { ColumnDef } from "./column";
import { TableConfig } from "./table-config";

export type TableConfigWithColumnMetas = TableConfig & { columnMetas: ColumnDef[] };