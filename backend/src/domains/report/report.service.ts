import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ReportAdSpend } from "./entities/report-ad-spend.entity";
import { AccountAdChannel } from "../channels/entities/account-ad-channel.entity";
import { DailySpendDto, AccountSpendDetailWithDailyDto } from "./dto/user-spend.dto";
import {
  AdSpendReportRequestDto,
  AdSpendReportResponseDto,
  AdSpendReportUserDto,
} from "./dto/ad-spend-report.dto";
import { formatDateToYMD } from "src/common/helper/date-time.helper";
import { AccountAdChannelRole } from "src/domains/channels/types/enums/account-ad-channel-role.enum";

@Injectable()
export class ReportService {
  constructor(
    @InjectRepository(ReportAdSpend)
    private readonly reportAdSpendRepo: Repository<ReportAdSpend>,
    @InjectRepository(AccountAdChannel)
    private readonly accountAdChannelRepo: Repository<AccountAdChannel>,
  ) {}

  /**
   * Lấy tổng spend cho dashboard (hôm nay, hôm qua, tuần trước)
   */
  async getDashboardData(adChannelIds?: number[]): Promise<{
    today: number;
    yesterday: number;
    lastWeek: number;
  }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const dayOfWeek = today.getDay();
    const daysToLastMonday = dayOfWeek === 0 ? 7 : dayOfWeek + 7 - 1;
    const lastMonday = new Date(today);
    lastMonday.setDate(today.getDate() - daysToLastMonday);
    lastMonday.setHours(0, 0, 0, 0);

    const lastSunday = new Date(lastMonday);
    lastSunday.setDate(lastMonday.getDate() + 6);

    const buildTotalQuery = () => {
      const qb = this.reportAdSpendRepo
        .createQueryBuilder("report")
        .select("SUM(report.spend)", "total");

      if (adChannelIds && adChannelIds.length > 0) {
        qb.andWhere("report.adChannelId IN (:...adChannelIds)", {
          adChannelIds,
        });
      }

      return qb;
    };

    const [todayResult, yesterdayResult, lastWeekResult] = await Promise.all([
      buildTotalQuery()
        .where("DATE(report.dateStart) = :date", { date: formatDateToYMD(today) })
        .andWhere("DATE(report.dateStop) = :date", { date: formatDateToYMD(today) })
        .getRawOne(),
      buildTotalQuery()
        .where("DATE(report.dateStart) = :date", { date: formatDateToYMD(yesterday) })
        .andWhere("DATE(report.dateStop) = :date", { date: formatDateToYMD(yesterday) })
        .getRawOne(),
      buildTotalQuery()
        .where("DATE(report.dateStart) >= :start", { start: formatDateToYMD(lastMonday) })
        .andWhere("DATE(report.dateStop) <= :end", { end: formatDateToYMD(lastSunday) })
        .getRawOne(),
    ]);

    return {
      today: parseFloat(todayResult?.total || "0"),
      yesterday: parseFloat(yesterdayResult?.total || "0"),
      lastWeek: parseFloat(lastWeekResult?.total || "0"),
    };
  }

  async getAdSpendReport(
    payload: AdSpendReportRequestDto,
  ): Promise<AdSpendReportResponseDto> {
    const { fromDate, toDate, userIds, adChannelIds, withDetail } = payload;

    const start = new Date(fromDate);
    const end = new Date(toDate);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new BadRequestException("fromDate/toDate không hợp lệ");
    }

    start.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);

    if (start > end) {
      throw new BadRequestException("fromDate phải nhỏ hơn hoặc bằng toDate");
    }

    const dateList: string[] = [];
    const cursor = new Date(start);
    while (cursor <= end) {
      dateList.push(formatDateToYMD(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }

    const dateSet = new Set(dateList);

    const response: AdSpendReportResponseDto = {
      range: {
        fromDate: dateList[0] ?? formatDateToYMD(start),
        toDate: dateList[dateList.length - 1] ?? formatDateToYMD(end),
      },
      totals: dateList.map((date) => ({ date, spend: 0 })),
      users: [],
    };

    if (dateList.length === 0) {
      return response;
    }

    const userIdFilter = userIds && userIds.length > 0 ? Array.from(new Set(userIds)) : undefined;
    const adChannelIdFilter =
      adChannelIds && adChannelIds.length > 0 ? Array.from(new Set(adChannelIds)) : undefined;

    type AdChannelMapping = {
      userId: number;
      fullName: string;
      adChannelName: string;
      adProviderId: string;
      hasCostOwnership: boolean;
    };

    const adChannelMappings = new Map<number, AdChannelMapping>();
    const userSummaries = new Map<number, { fullName: string }>();

    if (userIdFilter) {
      const mappingBuilder = this.accountAdChannelRepo
        .createQueryBuilder("aac")
        .leftJoin("aac.user", "user")
        .leftJoin("aac.adChannel", "adChannel")
        .select("aac.adChannelId", "adChannelId")
        .addSelect("aac.userId", "userId")
        .addSelect("user.fullName", "fullName")
        .addSelect("adChannel.adProviderName", "adChannelName")
        .addSelect("adChannel.adProviderId", "adProviderId")
        .addSelect("aac.roles", "roles")
        .where("aac.userId IN (:...userIds)", { userIds: userIdFilter })
        .andWhere("aac.isActive = :isActive", { isActive: true });

      if (adChannelIdFilter) {
        mappingBuilder.andWhere("aac.adChannelId IN (:...adChannelIds)", {
          adChannelIds: adChannelIdFilter,
        });
      }

      const rows = await mappingBuilder
        .groupBy("aac.adChannelId")
        .addGroupBy("aac.userId")
        .addGroupBy("user.fullName")
        .addGroupBy("adChannel.adProviderName")
        .addGroupBy("adChannel.adProviderId")
        .addGroupBy("aac.roles")
        .getRawMany<{
          adChannelId: string;
          userId: string;
          fullName: string | null;
          adChannelName: string | null;
          adProviderId: string | null;
          roles: string | null;
        }>();

      if (rows.length === 0) {
        return response;
      }

      rows.forEach((row) => {
        const adChannelId = Number(row.adChannelId);
        const userId = Number(row.userId);
        if (!Number.isFinite(adChannelId) || !Number.isFinite(userId)) {
          return;
        }

        const roleList = (row.roles ?? "")
          .split(",")
          .map((role: string) => role.trim())
          .filter(Boolean);
        const hasCostOwnership = roleList.includes(AccountAdChannelRole.COST_OWNER);

        if (!userSummaries.has(userId)) {
          userSummaries.set(userId, {
            fullName: row.fullName || `User ${userId}`,
          });
        }

        if (!adChannelMappings.has(adChannelId)) {
          adChannelMappings.set(adChannelId, {
            userId,
            fullName: row.fullName || `User ${userId}`,
            adChannelName: row.adChannelName || `Ad Channel ${adChannelId}`,
            adProviderId: row.adProviderId || "",
            hasCostOwnership,
          });
        } else if (hasCostOwnership) {
          const existing = adChannelMappings.get(adChannelId)!;
          existing.hasCostOwnership = true;
        }
      });
    }

    const effectiveAdChannelIds = userIdFilter
      ? Array.from(adChannelMappings.entries())
          .filter(([, mapping]) => mapping.hasCostOwnership)
          .map(([id]) => id)
      : adChannelIdFilter
      ? [...adChannelIdFilter]
      : undefined;

    let reportRows: Array<{ adChannelId: string; date: string | Date; spend: string }> = [];

    if (!effectiveAdChannelIds || effectiveAdChannelIds.length > 0) {
      const reportQuery = this.reportAdSpendRepo
        .createQueryBuilder("report")
        .select("report.adChannelId", "adChannelId")
        .addSelect("DATE(report.dateStart)", "date")
        .addSelect("SUM(report.spend)", "spend")
        .where("DATE(report.dateStart) >= :fromDate", {
          fromDate: response.range.fromDate,
        })
        .andWhere("DATE(report.dateStart) <= :toDate", {
          toDate: response.range.toDate,
        })
        .groupBy("report.adChannelId")
        .addGroupBy("DATE(report.dateStart)");

      if (effectiveAdChannelIds) {
        reportQuery.andWhere("report.adChannelId IN (:...adChannelIds)", {
          adChannelIds: effectiveAdChannelIds,
        });
      }

      reportRows = await reportQuery.getRawMany<{
        adChannelId: string;
        date: string | Date;
        spend: string;
      }>();
    }

    if (!userIdFilter) {
      const adChannelIdsFromReport = Array.from(
        new Set(
          reportRows
            .map((row) => Number(row.adChannelId))
            .filter((id) => Number.isFinite(id)),
        ),
      );

      if (adChannelIdsFromReport.length > 0) {
      const rows = await this.accountAdChannelRepo
          .createQueryBuilder("aac")
          .leftJoin("aac.user", "user")
          .leftJoin("aac.adChannel", "adChannel")
          .select("aac.adChannelId", "adChannelId")
          .addSelect("aac.userId", "userId")
          .addSelect("user.fullName", "fullName")
          .addSelect("adChannel.adProviderName", "adChannelName")
          .addSelect("adChannel.adProviderId", "adProviderId")
        .addSelect("aac.roles", "roles")
          .where("aac.adChannelId IN (:...adChannelIds)", {
            adChannelIds: adChannelIdsFromReport,
          })
          .andWhere("aac.isActive = :isActive", { isActive: true })
          .groupBy("aac.adChannelId")
          .addGroupBy("aac.userId")
          .addGroupBy("user.fullName")
          .addGroupBy("adChannel.adProviderName")
        .addGroupBy("adChannel.adProviderId")
        .addGroupBy("aac.roles")
          .getRawMany<{
            adChannelId: string;
            userId: string;
            fullName: string | null;
            adChannelName: string | null;
            adProviderId: string | null;
          roles: string | null;
          }>();

        rows.forEach((row) => {
          const adChannelId = Number(row.adChannelId);
          const userId = Number(row.userId);
          if (!Number.isFinite(adChannelId) || !Number.isFinite(userId)) {
            return;
          }

        const roleList = (row.roles ?? "")
          .split(",")
          .map((role: string) => role.trim())
          .filter(Boolean);
        const hasCostOwnership = roleList.includes(AccountAdChannelRole.COST_OWNER);

        if (!userSummaries.has(userId)) {
          userSummaries.set(userId, {
            fullName: row.fullName || `User ${userId}`,
          });
        }

        if (!hasCostOwnership) {
          return;
        }

          if (!adChannelMappings.has(adChannelId)) {
            adChannelMappings.set(adChannelId, {
              userId,
              fullName: row.fullName || `User ${userId}`,
              adChannelName: row.adChannelName || `Ad Channel ${adChannelId}`,
              adProviderId: row.adProviderId || "",
            hasCostOwnership,
            });
          }
        });
      }
    }

    const totalByDate = new Map<string, number>();
    const usersMap = new Map<
      number,
      {
        fullName: string;
        daily: Map<string, number>;
        totalSpend: number;
        accounts?: Map<
          number,
          {
            accountName: string;
            accountProviderId: string;
            daily: Map<string, number>;
            totalSpend: number;
          }
        >;
      }
    >();

    const normalizeDate = (value: string | Date): string => {
      if (value instanceof Date) {
        const temp = new Date(value);
        temp.setHours(0, 0, 0, 0);
        return formatDateToYMD(temp);
      }

      if (typeof value === "string" && value.trim() !== "") {
        const temp = new Date(value);
        if (!Number.isNaN(temp.getTime())) {
          temp.setHours(0, 0, 0, 0);
          return formatDateToYMD(temp);
        }
        return value.substring(0, 10);
      }

      return response.range.fromDate;
    };

    for (const row of reportRows) {
      const adChannelId = Number(row.adChannelId);
      if (!Number.isFinite(adChannelId)) continue;

      const dateStr = normalizeDate(row.date);
      if (!dateSet.has(dateStr)) continue;

      const spend = parseFloat(row.spend ?? "0") || 0;

      totalByDate.set(dateStr, (totalByDate.get(dateStr) ?? 0) + spend);

      const mapping = adChannelMappings.get(adChannelId);
      if (!mapping) continue;

      if (userIdFilter && !userIdFilter.includes(mapping.userId)) {
        continue;
      }

      let user = usersMap.get(mapping.userId);
      if (!user) {
        user = {
          fullName: mapping.fullName || `User ${mapping.userId}`,
          daily: new Map<string, number>(),
          totalSpend: 0,
          accounts: withDetail
            ? new Map<
                number,
                {
                  accountName: string;
                  accountProviderId: string;
                  daily: Map<string, number>;
                  totalSpend: number;
                }
              >()
            : undefined,
        };
        usersMap.set(mapping.userId, user);
      }

      user.totalSpend += spend;
      user.daily.set(dateStr, (user.daily.get(dateStr) ?? 0) + spend);

      if (withDetail && user.accounts) {
        let account = user.accounts.get(adChannelId);
        if (!account) {
          account = {
            accountName: mapping.adChannelName || `Ad Channel ${adChannelId}`,
            accountProviderId: mapping.adProviderId || "",
            daily: new Map<string, number>(),
            totalSpend: 0,
          };
          user.accounts.set(adChannelId, account);
        }

        account.totalSpend += spend;
        account.daily.set(dateStr, (account.daily.get(dateStr) ?? 0) + spend);
      }
    }

    for (const [userId, info] of userSummaries.entries()) {
      if (userIdFilter && !userIdFilter.includes(userId)) {
        continue;
      }

      if (!usersMap.has(userId)) {
        usersMap.set(userId, {
          fullName: info.fullName,
          daily: new Map<string, number>(),
          totalSpend: 0,
          accounts: withDetail
            ? new Map<
                number,
                {
                  accountName: string;
                  accountProviderId: string;
                  daily: Map<string, number>;
                  totalSpend: number;
                }
              >()
            : undefined,
        });
      }
    }

    response.totals = dateList.map((date) => {
      const spend = totalByDate.get(date) ?? 0;
      return {
        date,
        spend: Number(spend.toFixed(2)),
      };
    });

    const users: AdSpendReportUserDto[] = Array.from(usersMap.entries())
      .map(([userId, data]) => {
        const dailySpend: DailySpendDto[] = dateList.map((date) => {
          const spend = data.daily.get(date) ?? 0;
          return {
            date,
            spend: Number(spend.toFixed(2)),
          };
        });

        let accounts: AccountSpendDetailWithDailyDto[] | undefined;
        if (withDetail && data.accounts) {
          accounts = Array.from(data.accounts.entries())
            .map(([accountId, accountData]) => ({
              accountId,
              accountName: accountData.accountName,
              accountProviderId: accountData.accountProviderId,
              totalSpend: Number(accountData.totalSpend.toFixed(2)),
              dailySpend: dateList.map((date) => {
                const spend = accountData.daily.get(date) ?? 0;
                return {
                  date,
                  spend: Number(spend.toFixed(2)),
                };
              }),
            }))
            .sort((a, b) => b.totalSpend - a.totalSpend);
        }

        return {
          userId,
          fullName: data.fullName,
          totalSpend: Number(data.totalSpend.toFixed(2)),
          dailySpend,
          accounts,
        };
      })
      .sort((a, b) => b.totalSpend - a.totalSpend);

    response.users = users;

    return response;
  }
}
