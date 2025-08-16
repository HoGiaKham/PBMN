import { TableConfigColumn, TableConfigScope, TableConfigSource } from "../types";

export interface UpsertTableConfigDto {
	name: string;
	ownerId?: number | null;
	source: TableConfigSource;
	scope: TableConfigScope;
	columns: TableConfigColumn[];
}
