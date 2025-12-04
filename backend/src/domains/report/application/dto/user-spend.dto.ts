export class UserSpendSummaryDto {
  userId: string;
  fullName: string;
  totalSpend: number;
}

export class AccountSpendDetailDto {
  accountId: string;
  accountName: string;
  accountProviderId: string;
  totalSpend: number;
}

export class UserSpendDetailDto {
  userId: string;
  fullName: string;
  totalSpend: number;
  accounts: AccountSpendDetailDto[];
}

export class DailySpendDto {
  date: string; // YYYY-MM-DD
  spend: number;
}

export class UserSpendSummaryWithDailyDto {
  userId: string;
  fullName: string;
  totalSpend: number;
  dailySpend: DailySpendDto[];
}

export class AccountSpendDetailWithDailyDto {
  accountId: string;
  accountName: string;
  accountProviderId: string;
  totalSpend: number;
  dailySpend: DailySpendDto[];
}

export class UserSpendDetailWithDailyDto {
  userId: string;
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
