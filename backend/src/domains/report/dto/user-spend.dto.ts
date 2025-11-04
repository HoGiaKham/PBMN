export class UserSpendSummaryDto {
  userId: number;
  fullName: string;
  totalSpend: number;
}

export class AccountSpendDetailDto {
  accountId: number;
  accountName: string;
  accountProviderId: string;
  totalSpend: number;
}

export class UserSpendDetailDto {
  userId: number;
  fullName: string;
  totalSpend: number;
  accounts: AccountSpendDetailDto[];
}

export class DailySpendDto {
  date: string; // YYYY-MM-DD
  spend: number;
}

export class UserSpendSummaryWithDailyDto {
  userId: number;
  fullName: string;
  totalSpend: number;
  dailySpend: DailySpendDto[];
}

export class AccountSpendDetailWithDailyDto {
  accountId: number;
  accountName: string;
  accountProviderId: string;
  totalSpend: number;
  dailySpend: DailySpendDto[];
}

export class UserSpendDetailWithDailyDto {
  userId: number;
  fullName: string;
  totalSpend: number;
  accounts: AccountSpendDetailWithDailyDto[];
}

// Response DTOs để tránh union type với null
export class UserSpendDetailWithDailyResponseDto {
  success: boolean;
  data: UserSpendDetailWithDailyDto | null;
  message?: string;
}
