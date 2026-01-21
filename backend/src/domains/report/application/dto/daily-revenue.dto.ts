export class DailyRevenueDto {
  date: string | null;
  spend: number;
  messaging: number;
  initiateCheckout: number;
  purchase: number;
  // Task performance metrics
  newContactCount: number;
  oldContactCount: number;
  newOrderCount: number;
  oldOrderCount: number;
  newRevenue: number;
  oldRevenue: number;
  totalRevenue: number;
}

export class DailyRevenueResponseDto {
  range: {
    fromDate: string;
    toDate: string;
  };
  data: DailyRevenueDto[];
  totalData: DailyRevenueDto | null;
}
