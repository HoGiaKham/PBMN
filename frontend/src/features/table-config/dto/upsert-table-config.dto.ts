import { TableConfigColumn, TableConfigScope } from "../types";

export interface UpsertTableConfigDto {
	name: string;
	ownerId?: number;
	scope: TableConfigScope;
	columns: TableConfigColumn[];
}
