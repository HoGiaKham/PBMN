export class DailyRevenueDto {
  date: string;
  spend: number;
  messaging: number;
  initiateCheckout: number;
  purchase: number;
}

export class DailyRevenueResponseDto {
  range: {
    fromDate: string;
    toDate: string;
  };
  data: DailyRevenueDto[];
}

