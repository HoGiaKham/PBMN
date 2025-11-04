import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ReportAdSpend } from "./entities/report-ad-spend.entity";
import { AccountAdChannel } from "../channels/entities/account-ad-channel.entity";
import { User } from "../users/entities/user.entity";
import {
  UserSpendSummaryDto,
  UserSpendDetailDto,
  AccountSpendDetailDto,
  DailySpendDto,
  UserSpendSummaryWithDailyDto,
  AccountSpendDetailWithDailyDto,
  UserSpendDetailWithDailyDto,
} from "./dto/user-spend.dto";

@Injectable()
export class ReportService {
  constructor(
    @InjectRepository(ReportAdSpend)
    private readonly reportAdSpendRepo: Repository<ReportAdSpend>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  /**
   * Lấy tổng spend hôm nay với filter theo adChannelIds
   */
  async getTodayTotal(adChannelIds?: number[]): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const qb = this.reportAdSpendRepo
      .createQueryBuilder("report")
      .select("SUM(report.spend)", "total")
      .where("DATE(report.dateStart) = DATE(:today)", { today })
      .andWhere("DATE(report.dateStop) = DATE(:today)", { today });

    if (adChannelIds && adChannelIds.length > 0) {
      qb.andWhere("report.adChannelId IN (:...adChannelIds)", {
        adChannelIds,
      });
    }

    const result = await qb.getRawOne();
    return parseFloat(result?.total || "0");
  }

  /**
   * Lấy tổng spend hôm qua với filter theo adChannelIds
   */
  async getYesterdayTotal(adChannelIds?: number[]): Promise<number> {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);

    const qb = this.reportAdSpendRepo
      .createQueryBuilder("report")
      .select("SUM(report.spend)", "total")
      .where("DATE(report.dateStart) = DATE(:yesterday)", { yesterday })
      .andWhere("DATE(report.dateStop) = DATE(:yesterday)", { yesterday });

    if (adChannelIds && adChannelIds.length > 0) {
      qb.andWhere("report.adChannelId IN (:...adChannelIds)", {
        adChannelIds,
      });
    }

    const result = await qb.getRawOne();
    return parseFloat(result?.total || "0");
  }

  /**
   * Lấy tổng spend tuần trước với filter theo adChannelIds
   */
  async getLastWeekTotal(adChannelIds?: number[]): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Tính thứ 2 tuần trước
    const dayOfWeek = today.getDay(); // 0 = Chủ nhật, 1 = Thứ 2, ..., 6 = Thứ 7
    const daysToLastMonday = dayOfWeek === 0 ? 7 : dayOfWeek + 7 - 1;
    const lastMonday = new Date(today);
    lastMonday.setDate(today.getDate() - daysToLastMonday);
    lastMonday.setHours(0, 0, 0, 0);

    // Chủ nhật tuần trước (Thứ 2 + 6 ngày)
    const lastSunday = new Date(lastMonday);
    lastSunday.setDate(lastMonday.getDate() + 6);
    lastSunday.setHours(23, 59, 59, 999);

    const qb = this.reportAdSpendRepo
      .createQueryBuilder("report")
      .select("SUM(report.spend)", "total")
      .where("DATE(report.dateStart) >= DATE(:lastMonday)", {
        lastMonday,
      })
      .andWhere("DATE(report.dateStop) <= DATE(:lastSunday)", {
        lastSunday,
      });

    if (adChannelIds && adChannelIds.length > 0) {
      qb.andWhere("report.adChannelId IN (:...adChannelIds)", {
        adChannelIds,
      });
    }

    const result = await qb.getRawOne();
    return parseFloat(result?.total || "0");
  }

  /**
   * Lấy tổng spend cho dashboard (hôm nay, hôm qua, tuần trước)
   */
  async getDashboardData(
    adChannelIds?: number[],
  ): Promise<{
    today: number;
    yesterday: number;
    lastWeek: number;
  }> {
    const [today, yesterday, lastWeek] = await Promise.all([
      this.getTodayTotal(adChannelIds),
      this.getYesterdayTotal(adChannelIds),
      this.getLastWeekTotal(adChannelIds),
    ]);

    return {
      today,
      yesterday,
      lastWeek,
    };
  }

  /**
   * Lấy danh sách users với tổng spend (summary mode)
   */
  async getUserSpendSummary(): Promise<UserSpendSummaryDto[]> {
    // Dùng subquery để tránh tính trùng khi 1 user có nhiều accounts cùng kết nối với 1 adChannel
    const qb = this.reportAdSpendRepo
      .createQueryBuilder("report")
      .innerJoin(
        AccountAdChannel,
        "aac",
        "aac.adChannelId = report.adChannelId",
      )
      .innerJoin(User, "user", "user.id = aac.userId")
      .select("user.id", "userId")
      .addSelect("user.fullName", "fullName")
      .addSelect("report.adChannelId", "adChannelId")
      .addSelect("SUM(report.spend)", "spend")
      .groupBy("user.id")
      .addGroupBy("user.fullName")
      .addGroupBy("report.adChannelId");

    // Tính tổng lại sau khi group by user và adChannel
    const subQueryResults = await qb.getRawMany();

    // Group lại theo user và SUM
    const userSpendMap = new Map<number, { fullName: string; totalSpend: number }>();

    subQueryResults.forEach((r) => {
      const userId = r.userId;
      const spend = parseFloat(r.spend || "0");

      if (userSpendMap.has(userId)) {
        const existing = userSpendMap.get(userId)!;
        existing.totalSpend += spend;
      } else {
        userSpendMap.set(userId, {
          fullName: r.fullName || `User ${userId}`,
          totalSpend: spend,
        });
      }
    });

    // Convert map to array and sort by totalSpend DESC
    const results: UserSpendSummaryDto[] = Array.from(userSpendMap.entries())
      .map(([userId, data]) => ({
        userId,
        fullName: data.fullName,
        totalSpend: data.totalSpend,
      }))
      .sort((a, b) => b.totalSpend - a.totalSpend);

    return results;
  }

  /**
   * Lấy chi tiết spend của 1 user với breakdown theo account
   */
  async getUserSpendDetail(userId: number): Promise<UserSpendDetailDto | null> {
    // Lấy thông tin user
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      return null;
    }

    // Lấy tổng spend của user (group by adChannelId trước để tránh tính trùng)
    const totalQb = this.reportAdSpendRepo
      .createQueryBuilder("report")
      .innerJoin(
        AccountAdChannel,
        "aac",
        "aac.adChannelId = report.adChannelId AND aac.userId = :userId",
        { userId },
      )
      .select("report.adChannelId", "adChannelId")
      .addSelect("SUM(report.spend)", "spend")
      .groupBy("report.adChannelId");

    const totalResults = await totalQb.getRawMany();
    const totalSpend = totalResults.reduce(
      (sum, r) => sum + parseFloat(r.spend || "0"),
      0,
    );

    // Lấy breakdown theo account (group by account và adChannelId trước)
    const detailQb = this.reportAdSpendRepo
      .createQueryBuilder("report")
      .innerJoin(
        AccountAdChannel,
        "aac",
        "aac.adChannelId = report.adChannelId AND aac.userId = :userId",
        { userId },
      )
      .innerJoin("aac.account", "account")
      .select("account.id", "accountId")
      .addSelect("account.providerAccountName", "accountName")
      .addSelect("account.providerAccountId", "accountProviderId")
      .addSelect("report.adChannelId", "adChannelId")
      .addSelect("SUM(report.spend)", "spend")
      .groupBy("account.id")
      .addGroupBy("account.providerAccountName")
      .addGroupBy("account.providerAccountId")
      .addGroupBy("report.adChannelId");

    const accountResults = await detailQb.getRawMany();

    // Group lại theo account và SUM
    const accountSpendMap = new Map<
      number,
      { accountName: string; accountProviderId: string; totalSpend: number }
    >();

    accountResults.forEach((r) => {
      const accountId = r.accountId;
      const spend = parseFloat(r.spend || "0");

      if (accountSpendMap.has(accountId)) {
        const existing = accountSpendMap.get(accountId)!;
        existing.totalSpend += spend;
      } else {
        accountSpendMap.set(accountId, {
          accountName: r.accountName || `Account ${accountId}`,
          accountProviderId: r.accountProviderId,
          totalSpend: spend,
        });
      }
    });

    // Convert map to array and sort by totalSpend DESC
    const accounts: AccountSpendDetailDto[] = Array.from(accountSpendMap.entries())
      .map(([accountId, data]) => ({
        accountId,
        accountName: data.accountName,
        accountProviderId: data.accountProviderId,
        totalSpend: data.totalSpend,
      }))
      .sort((a, b) => b.totalSpend - a.totalSpend);

    return {
      userId: user.id,
      fullName: user.fullName || `User ${user.id}`,
      totalSpend,
      accounts,
    };
  }

  /**
   * Lấy danh sách users với tổng spend và breakdown theo ngày
   */
  async getUserSpendSummaryWithDaily(
    fromDate: Date,
    toDate: Date,
    adChannelIds?: number[],
  ): Promise<UserSpendSummaryWithDailyDto[]> {
    // Tạo danh sách các ngày trong khoảng
    const dates: Date[] = [];
    const current = new Date(fromDate);
    current.setHours(0, 0, 0, 0);
    const end = new Date(toDate);
    end.setHours(23, 59, 59, 999);

    while (current <= end) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }

    // Lấy dữ liệu cho mỗi ngày
    const qb = this.reportAdSpendRepo
      .createQueryBuilder("report")
      .innerJoin(
        AccountAdChannel,
        "aac",
        "aac.adChannelId = report.adChannelId",
      )
      .innerJoin(User, "user", "user.id = aac.userId")
      .select("user.id", "userId")
      .addSelect("user.fullName", "fullName")
      .addSelect("report.adChannelId", "adChannelId")
      .addSelect("DATE(report.dateStart)", "date")
      .addSelect("SUM(report.spend)", "spend")
      .where("DATE(report.dateStart) >= DATE(:fromDate)", { fromDate })
      .andWhere("DATE(report.dateStart) <= DATE(:toDate)", { toDate })
      .groupBy("user.id")
      .addGroupBy("user.fullName")
      .addGroupBy("report.adChannelId")
      .addGroupBy("DATE(report.dateStart)");

    if (adChannelIds && adChannelIds.length > 0) {
      qb.andWhere("report.adChannelId IN (:...adChannelIds)", {
        adChannelIds,
      });
    }

    const results = await qb.getRawMany();

    // Group theo user và date
    const userDateMap = new Map<
      string,
      { userId: number; fullName: string; date: string; spend: number }
    >();

    results.forEach((r) => {
      // DATE() trong MySQL trả về string YYYY-MM-DD, nhưng có thể có format khác tùy DB
      // Normalize date string về YYYY-MM-DD
      let dateStr = r.date;
      if (dateStr instanceof Date) {
        const year = dateStr.getFullYear();
        const month = String(dateStr.getMonth() + 1).padStart(2, "0");
        const day = String(dateStr.getDate()).padStart(2, "0");
        dateStr = `${year}-${month}-${day}`;
      } else if (typeof dateStr === "string") {
        // Nếu là string, đảm bảo format đúng YYYY-MM-DD
        const dateObj = new Date(dateStr);
        if (!isNaN(dateObj.getTime())) {
          const year = dateObj.getFullYear();
          const month = String(dateObj.getMonth() + 1).padStart(2, "0");
          const day = String(dateObj.getDate()).padStart(2, "0");
          dateStr = `${year}-${month}-${day}`;
        }
      }
      
      const key = `${r.userId}_${dateStr}`;
      const spend = parseFloat(r.spend || "0");

      if (userDateMap.has(key)) {
        const existing = userDateMap.get(key)!;
        existing.spend += spend;
      } else {
        userDateMap.set(key, {
          userId: r.userId,
          fullName: r.fullName || `User ${r.userId}`,
          date: dateStr,
          spend,
        });
      }
    });

    // Tạo map user với daily spend
    const userMap = new Map<
      number,
      { fullName: string; dailySpend: Map<string, number>; totalSpend: number }
    >();

    userDateMap.forEach((data) => {
      const { userId, fullName, date, spend } = data;

      if (!userMap.has(userId)) {
        userMap.set(userId, {
          fullName,
          dailySpend: new Map(),
          totalSpend: 0,
        });
      }

      const user = userMap.get(userId)!;
      const existingSpend = user.dailySpend.get(date) || 0;
      user.dailySpend.set(date, existingSpend + spend);
      user.totalSpend += spend;
    });

    // Convert sang DTO format
    const response: UserSpendSummaryWithDailyDto[] = Array.from(
      userMap.entries(),
    ).map(([userId, data]) => {
      const dailySpend: DailySpendDto[] = dates.map((date) => {
        // Format date thành YYYY-MM-DD
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        const dateStr = `${year}-${month}-${day}`;
        
        // Lấy spend từ map (có thể date từ DB có format khác, nên thử cả 2)
        let spend = data.dailySpend.get(dateStr) || 0;
        
        // Nếu không tìm thấy, thử tìm với các format khác từ DB
        if (spend === 0) {
          // DATE() trong MySQL trả về YYYY-MM-DD nhưng có thể có timezone issues
          for (const [key, value] of data.dailySpend.entries()) {
            if (key.includes(dateStr) || dateStr.includes(key)) {
              spend = value;
              break;
            }
          }
        }
        
        return {
          date: dateStr,
          spend,
        };
      });

      return {
        userId,
        fullName: data.fullName,
        totalSpend: data.totalSpend,
        dailySpend,
      };
    });

    return response.sort((a, b) => b.totalSpend - a.totalSpend);
  }

  /**
   * Lấy chi tiết spend của 1 user với breakdown theo account và ngày
   */
  async getUserSpendDetailWithDaily(
    userId: number,
    fromDate: Date,
    toDate: Date,
    adChannelIds?: number[],
  ): Promise<UserSpendDetailWithDailyDto | null> {
    // Lấy thông tin user
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      return null;
    }

    // Tạo danh sách các ngày trong khoảng
    const dates: Date[] = [];
    const current = new Date(fromDate);
    current.setHours(0, 0, 0, 0);
    const end = new Date(toDate);
    end.setHours(23, 59, 59, 999);

    while (current <= end) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }

    // Lấy dữ liệu breakdown theo account và ngày
    const qb = this.reportAdSpendRepo
      .createQueryBuilder("report")
      .innerJoin(
        AccountAdChannel,
        "aac",
        "aac.adChannelId = report.adChannelId AND aac.userId = :userId",
        { userId },
      )
      .innerJoin("aac.account", "account")
      .select("account.id", "accountId")
      .addSelect("account.providerAccountName", "accountName")
      .addSelect("account.providerAccountId", "accountProviderId")
      .addSelect("report.adChannelId", "adChannelId")
      .addSelect("DATE(report.dateStart)", "date")
      .addSelect("SUM(report.spend)", "spend")
      .where("DATE(report.dateStart) >= DATE(:fromDate)", { fromDate })
      .andWhere("DATE(report.dateStart) <= DATE(:toDate)", { toDate })
      .groupBy("account.id")
      .addGroupBy("account.providerAccountName")
      .addGroupBy("account.providerAccountId")
      .addGroupBy("report.adChannelId")
      .addGroupBy("DATE(report.dateStart)");

    if (adChannelIds && adChannelIds.length > 0) {
      qb.andWhere("report.adChannelId IN (:...adChannelIds)", {
        adChannelIds,
      });
    }

    const results = await qb.getRawMany();

    // Group theo account và date
    const accountDateMap = new Map<
      string,
      {
        accountId: number;
        accountName: string;
        accountProviderId: string;
        date: string;
        spend: number;
      }
    >();

    results.forEach((r) => {
      // Normalize date string về YYYY-MM-DD
      let dateStr = r.date;
      if (dateStr instanceof Date) {
        const year = dateStr.getFullYear();
        const month = String(dateStr.getMonth() + 1).padStart(2, "0");
        const day = String(dateStr.getDate()).padStart(2, "0");
        dateStr = `${year}-${month}-${day}`;
      } else if (typeof dateStr === "string") {
        const dateObj = new Date(dateStr);
        if (!isNaN(dateObj.getTime())) {
          const year = dateObj.getFullYear();
          const month = String(dateObj.getMonth() + 1).padStart(2, "0");
          const day = String(dateObj.getDate()).padStart(2, "0");
          dateStr = `${year}-${month}-${day}`;
        }
      }
      
      const key = `${r.accountId}_${dateStr}`;
      const spend = parseFloat(r.spend || "0");

      if (accountDateMap.has(key)) {
        const existing = accountDateMap.get(key)!;
        existing.spend += spend;
      } else {
        accountDateMap.set(key, {
          accountId: r.accountId,
          accountName: r.accountName || `Account ${r.accountId}`,
          accountProviderId: r.accountProviderId,
          date: dateStr,
          spend,
        });
      }
    });

    // Tạo map account với daily spend
    const accountMap = new Map<
      number,
      {
        accountName: string;
        accountProviderId: string;
        dailySpend: Map<string, number>;
        totalSpend: number;
      }
    >();

    accountDateMap.forEach((data) => {
      const { accountId, accountName, accountProviderId, date, spend } = data;

      if (!accountMap.has(accountId)) {
        accountMap.set(accountId, {
          accountName,
          accountProviderId,
          dailySpend: new Map(),
          totalSpend: 0,
        });
      }

      const account = accountMap.get(accountId)!;
      const existingSpend = account.dailySpend.get(date) || 0;
      account.dailySpend.set(date, existingSpend + spend);
      account.totalSpend += spend;
    });

    // Convert sang DTO format
    const accounts: AccountSpendDetailWithDailyDto[] = Array.from(
      accountMap.entries(),
    ).map(([accountId, data]) => {
      const dailySpend: DailySpendDto[] = dates.map((date) => {
        // Format date thành YYYY-MM-DD
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        const dateStr = `${year}-${month}-${day}`;
        
        // Lấy spend từ map
        let spend = data.dailySpend.get(dateStr) || 0;
        
        // Nếu không tìm thấy, thử tìm với các format khác từ DB
        if (spend === 0) {
          for (const [key, value] of data.dailySpend.entries()) {
            if (key.includes(dateStr) || dateStr.includes(key)) {
              spend = value;
              break;
            }
          }
        }
        
        return {
          date: dateStr,
          spend,
        };
      });

      return {
        accountId,
        accountName: data.accountName,
        accountProviderId: data.accountProviderId,
        totalSpend: data.totalSpend,
        dailySpend,
      };
    });

    const totalSpend = accounts.reduce(
      (sum, acc) => sum + acc.totalSpend,
      0,
    );

    return {
      userId: user.id,
      fullName: user.fullName || `User ${user.id}`,
      totalSpend,
      accounts: accounts.sort((a, b) => b.totalSpend - a.totalSpend),
    };
  }
}
