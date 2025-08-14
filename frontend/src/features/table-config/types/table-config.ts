export enum TableConfigScope {
  USER = 'user',
  GLOBAL = 'global',
}

export interface TableConfigColumn {
  columnId: number;
  selected: boolean;   // lấy dữ liệu?
  visible: boolean;    // hiển thị?
  orderIndex: number;  // vị trí trong UI
}

export interface TableConfig {
  id: number;
  name: string;
  ownerId: number | null;
  scope: TableConfigScope;
  columns: TableConfigColumn[];
  createdAt: string; // ISO
  updatedAt: string; // ISO
}
