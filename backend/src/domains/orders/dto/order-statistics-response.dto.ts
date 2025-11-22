export interface OrderStatisticsItem {
  status: string;
  count: number;
}

export interface OrderStatisticsResponse {
  statistics: OrderStatisticsItem[];
  total: number;
}

