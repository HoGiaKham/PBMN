import { TableConfigSource } from "./column";

export enum TableConfigScope {
  USER = 'user',
  GLOBAL = 'global',
}

export interface TableConfigColumn {
  columnId: number;
  orderIndex: number;  // vị trí trong UI
}

export interface TableConfig {
  id: number;
  name: string;
  ownerId?: number | null;
  scope: TableConfigScope;
  source: TableConfigSource;
  columns: TableConfigColumn[];
  createdAt: Date; // ISO
  updatedAt: Date; // ISO
}
