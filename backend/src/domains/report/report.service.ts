import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ReportAdSpend } from "./domain/entities/report-ad-spend.entity";
import { AccountAdChannel } from "../channels/domain/entities/account-ad-channel.entity";
import {
  AdSpendReportRequestDto,
  AdSpendUsersReportResponseDto,
  AdSpendChannelsReportResponseDto,
  AdSpendUserSummaryDto,
  AdSpendChannelSummaryDto,
  AdSpendReportRangeDto,
} from "./application/dto/ad-spend-report.dto";
import { formatDateToYMD } from "src/common/helper/date-time.helper";
import { AccountAdChannelRole } from "src/domains/channels/types/enums/account-ad-channel-role.enum";
import { ReportProducer } from "src/interfaces/queue/producers/report.producer";
import { HttpResult } from "src/shared/dtos/http-result.dto";

@Injectable()
export class ReportService {
  constructor(
    @InjectRepository(ReportAdSpend)
    private readonly reportAdSpendRepo: Repository<ReportAdSpend>,
    @InjectRepository(AccountAdChannel)
    private readonly accountAdChannelRepo: Repository<AccountAdChannel>,

    private readonly reportProducer: ReportProducer,
  ) {}

  private async resolveEffectiveAdChannelIds(): Promise<string[] | undefined> {
    const rows = await this.accountAdChannelRepo
      .createQueryBuilder("aac")
      .select("aac.ad_channel_id", "adChannelId")
      .addSelect("aac.roles", "roles")
      .andWhere("aac.is_active = :isActive", { isActive: true })
      .getRawMany<{
        adChannelId: string;
        roles: AccountAdChannelRole[] | null;
      }>();

    const channelSet = new Set<string>();

    rows.forEach((row) => {
      const id = row.adChannelId?.toString();
      if (!id) {
        return;
      }

      const roleList = Array.isArray(row.roles) ? row.roles : [];

      if (!roleList.includes(AccountAdChannelRole.COST_OWNER)) {
        return;
      }

      channelSet.add(id);
    });

    return Array.from(channelSet);
  }

  /**
   * Lấy tổng spend cho dashboard (hôm nay, hôm qua, tuần/tháng và kỳ trước)
   */
  async getDashboardData(): Promise<{
    today: number;
    yesterday: number;
    thisWeek: number;
    previousWeek: number;
    thisMonth: number;
    previousMonth: number;
  }> {
    const effectiveAdChannelIds = await this.resolveEffectiveAdChannelIds();

    if (effectiveAdChannelIds && effectiveAdChannelIds.length === 0) {
      return {
        today: 0,
        yesterday: 0,
        thisWeek: 0,
        previousWeek: 0,
        thisMonth: 0,
        previousMonth: 0,
      };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const thisWeekStart = new Date(today);
    const dayOfWeek = thisWeekStart.getDay();
    const diffToMonday = (dayOfWeek + 6) % 7;
    thisWeekStart.setDate(thisWeekStart.getDate() - diffToMonday);
    thisWeekStart.setHours(0, 0, 0, 0);

    const thisWeekEnd = new Date(thisWeekStart);
    thisWeekEnd.setDate(thisWeekStart.getDate() + 6);

    const previousWeekStart = new Date(thisWeekStart);
    previousWeekStart.setDate(thisWeekStart.getDate() - 7);
    previousWeekStart.setHours(0, 0, 0, 0);

    const previousWeekEnd = new Date(previousWeekStart);
    previousWeekEnd.setDate(previousWeekStart.getDate() + 6);

    const thisMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    thisMonthStart.setHours(0, 0, 0, 0);
    const thisMonthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);

    const previousMonthStart = new Date(
      today.getFullYear(),
      today.getMonth() - 1,
      1,
    );
    previousMonthStart.setHours(0, 0, 0, 0);
    const previousMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);

    const buildTotalQuery = () => {
      const qb = this.reportAdSpendRepo
        .createQueryBuilder("report")
        .select("SUM(report.spend)", "total")
        .where("1=1");
      if (effectiveAdChannelIds && effectiveAdChannelIds.length > 0) {
        qb.andWhere("report.ad_channel_id IN (:...adChannelIds)", {
          adChannelIds: effectiveAdChannelIds,
        });
      }

      return qb;
    };

    const [
      todayResult,
      yesterdayResult,
      thisWeekResult,
      previousWeekResult,
      thisMonthResult,
      previousMonthResult,
    ] = await Promise.all([
      buildTotalQuery()
        .andWhere("DATE(report.date_start) = :date", {
          date: formatDateToYMD(today),
        })
        .andWhere("DATE(report.date_stop) = :date", {
          date: formatDateToYMD(today),
        })
        .getRawOne(),
      buildTotalQuery()
        .andWhere("DATE(report.date_start) = :date", {
          date: formatDateToYMD(yesterday),
        })
        .andWhere("DATE(report.date_stop) = :date", {
          date: formatDateToYMD(yesterday),
        })
        .getRawOne(),
      buildTotalQuery()
        .andWhere("DATE(report.date_start) >= :start", {
          start: formatDateToYMD(thisWeekStart),
        })
        .andWhere("DATE(report.date_stop) <= :end", {
          end: formatDateToYMD(thisWeekEnd),
        })
        .getRawOne(),
      buildTotalQuery()
        .andWhere("DATE(report.date_start) >= :start", {
          start: formatDateToYMD(previousWeekStart),
        })
        .andWhere("DATE(report.date_stop) <= :end", {
          end: formatDateToYMD(previousWeekEnd),
        })
        .getRawOne(),
      buildTotalQuery()
        .andWhere("DATE(report.date_start) >= :start", {
          start: formatDateToYMD(thisMonthStart),
        })
        .andWhere("DATE(report.date_stop) <= :end", {
          end: formatDateToYMD(thisMonthEnd),
        })
        .getRawOne(),
      buildTotalQuery()
        .andWhere("DATE(report.date_start) >= :start", {
          start: formatDateToYMD(previousMonthStart),
        })
        .andWhere("DATE(report.date_stop) <= :end", {
          end: formatDateToYMD(previousMonthEnd),
        })
        .getRawOne(),
    ]);

    return {
      today: parseFloat(todayResult?.total || "0"),
      yesterday: parseFloat(yesterdayResult?.total || "0"),
      thisWeek: parseFloat(thisWeekResult?.total || "0"),
      previousWeek: parseFloat(previousWeekResult?.total || "0"),
      thisMonth: parseFloat(thisMonthResult?.total || "0"),
      previousMonth: parseFloat(previousMonthResult?.total || "0"),
    };
  }

  private buildDateRange(payload: AdSpendReportRequestDto): {
    range: AdSpendReportRangeDto;
    dateList: string[];
    start: Date;
    end: Date;
  } {
    const start = new Date(payload.fromDate);
    const end = new Date(payload.toDate);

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

    const range: AdSpendReportRangeDto = {
      fromDate: dateList[0] ?? formatDateToYMD(start),
      toDate: dateList[dateList.length - 1] ?? formatDateToYMD(end),
    };

    return { range, dateList, start, end };
  }

  private normalizeDateValue(value: string | Date): string {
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

    return "";
  }

  private async fetchActiveUserChannels(
    userIds?: string[],
    adChannelIds?: string[],
  ): Promise<{
    userMap: Map<string, { fullName: string; adChannelIds: Set<string> }>;
    channelMap: Map<
      string,
      {
        userId: string;
        adChannelId: string;
        userFullName: string;
        adChannelName: string;
        adProviderId: string;
      }
    >;
  }> {
    const qb = this.accountAdChannelRepo
      .createQueryBuilder("aac")
      .leftJoin("aac.user", "user")
      .leftJoin("aac.adChannel", "adChannel")
      .select("aac.user_id", "userId")
      .addSelect("user.full_name", "fullName")
      .addSelect("aac.ad_channel_id", "adChannelId")
      .addSelect("adChannel.ad_provider_name", "adChannelName")
      .addSelect("adChannel.ad_provider_id", "adProviderId")
      .where("aac.is_active = :isActive", { isActive: true })
      .andWhere(`aac.roles @> CAST(:role AS jsonb)`, {
        role: JSON.stringify([AccountAdChannelRole.COST_OWNER]),
      });

    if (userIds && userIds.length > 0) {
      qb.andWhere("aac.user_id IN (:...userIds)", {
        userIds: Array.from(new Set(userIds)),
      });
    }

    if (adChannelIds && adChannelIds.length > 0) {
      qb.andWhere("aac.ad_channel_id IN (:...adChannelIds)", {
        adChannelIds: Array.from(new Set(adChannelIds)),
      });
    }

    const rows = await qb.getRawMany<{
      userId: string;
      fullName: string | null;
      adChannelId: string;
      adChannelName: string | null;
      adProviderId: string | null;
    }>();

    const userMap = new Map<
      string,
      { fullName: string; adChannelIds: Set<string> }
    >();
    const channelMap = new Map<
      string,
      {
        userId: string;
        adChannelId: string;
        userFullName: string;
        adChannelName: string;
        adProviderId: string;
      }
    >();

    rows.forEach((row) => {
      const userId = row.userId?.toString();
      const adChannelId = row.adChannelId?.toString();

      if (!userId || !adChannelId) {
        return;
      }

      const fullName = row.fullName ?? `User ${userId}`;
      const adChannelName = row.adChannelName ?? `Ad Channel ${adChannelId}`;
      const adProviderId = row.adProviderId ?? "";
      const compositeKey = `${userId}_${adChannelId}`;

      if (!userMap.has(userId)) {
        userMap.set(userId, { fullName, adChannelIds: new Set<string>() });
      }

      userMap.get(userId)!.adChannelIds.add(adChannelId);

      if (!channelMap.has(compositeKey)) {
        channelMap.set(compositeKey, {
          userId,
          adChannelId,
          userFullName: fullName,
          adChannelName,
          adProviderId,
        });
      }
    });

    return { userMap, channelMap };
  }

  private async fetchSpendByAdChannels(
    fromDate: string,
    toDate: string,
    adChannelIds: string[],
  ): Promise<
    Array<{ adChannelId: string; date: string | Date; spend: string }>
  > {
    if (adChannelIds.length === 0) {
      return [];
    }

    return this.reportAdSpendRepo
      .createQueryBuilder("report")
      .select("report.adChannelId", "adChannelId")
      .addSelect("DATE(report.dateStart)", "date")
      .addSelect("SUM(report.spend)", "spend")
      .where("DATE(report.dateStart) >= :fromDate", { fromDate })
      .andWhere("DATE(report.dateStart) <= :toDate", { toDate })
      .andWhere("report.adChannelId IN (:...adChannelIds)", { adChannelIds })
      .groupBy("report.adChannelId")
      .addGroupBy("DATE(report.dateStart)")
      .getRawMany();
  }

  async getAdSpendUsersReport(
    payload: AdSpendReportRequestDto,
  ): Promise<AdSpendUsersReportResponseDto> {
    const { range, dateList } = this.buildDateRange(payload);

    if (dateList.length === 0) {
      return {
        range,
        totals: [],
        users: [],
      };
    }

    const { userMap, channelMap } = await this.fetchActiveUserChannels(
      payload.userIds,
      payload.adChannelIds,
    );

    if (userMap.size === 0) {
      return {
        range,
        totals: dateList.map((date) => ({ date, spend: 0 })),
        users: [],
      };
    }

    const channelEntries = Array.from(channelMap.entries());
    const adChannelIds = Array.from(
      new Set(channelEntries.map(([, info]) => info.adChannelId)),
    );

    if (adChannelIds.length === 0) {
      return {
        range,
        totals: dateList.map((date) => ({ date, spend: 0 })),
        users: Array.from(userMap.entries()).map(([userId, info]) => ({
          userId,
          fullName: info.fullName,
          totalSpend: 0,
          adChannelIds: Array.from(info.adChannelIds),
          dailySpend: dateList.map((date) => ({ date, spend: 0 })),
        })),
      };
    }

    const channelMappingsByChannelId = new Map<
      string,
      Array<{ key: string; mapping: (typeof channelEntries)[number][1] }>
    >();

    channelEntries.forEach(([key, mapping]) => {
      if (!channelMappingsByChannelId.has(mapping.adChannelId)) {
        channelMappingsByChannelId.set(mapping.adChannelId, []);
      }
      channelMappingsByChannelId
        .get(mapping.adChannelId)!
        .push({ key, mapping });
    });

    const spendRows = await this.fetchSpendByAdChannels(
      range.fromDate,
      range.toDate,
      adChannelIds,
    );

    const totalsMap = new Map<string, number>();
    dateList.forEach((date) => totalsMap.set(date, 0));

    const userDailyMap = new Map<string, Map<string, number>>();
    const userTotalSpend = new Map<string, number>();
    userMap.forEach((_, userId) => {
      const daily = new Map<string, number>();
      dateList.forEach((date) => daily.set(date, 0));
      userDailyMap.set(userId, daily);
      userTotalSpend.set(userId, 0);
    });

    spendRows.forEach((row) => {
      const adChannelId = row.adChannelId?.toString();
      if (!adChannelId) {
        return;
      }
      const channelMappings = channelMappingsByChannelId.get(adChannelId);
      if (!channelMappings || channelMappings.length === 0) {
        return;
      }

      const normalizedDate =
        this.normalizeDateValue(row.date) || range.fromDate;
      if (!totalsMap.has(normalizedDate)) {
        return;
      }

      const spend = parseFloat(row.spend ?? "0") || 0;
      totalsMap.set(
        normalizedDate,
        (totalsMap.get(normalizedDate) ?? 0) + spend,
      );

      channelMappings.forEach(({ mapping }) => {
        const daily = userDailyMap.get(mapping.userId);
        if (!daily) {
          return;
        }

        daily.set(normalizedDate, (daily.get(normalizedDate) ?? 0) + spend);
        userTotalSpend.set(
          mapping.userId,
          (userTotalSpend.get(mapping.userId) ?? 0) + spend,
        );
      });
    });

    const totals = dateList.map((date) => ({
      date,
      spend: Number((totalsMap.get(date) ?? 0).toFixed(2)),
    }));

    const users: AdSpendUserSummaryDto[] = Array.from(userMap.entries())
      .map(([userId, info]) => {
        const dailySpend = dateList.map((date) => ({
          date,
          spend: Number((userDailyMap.get(userId)?.get(date) ?? 0).toFixed(2)),
        }));

        return {
          userId,
          fullName: info.fullName,
          totalSpend: Number((userTotalSpend.get(userId) ?? 0).toFixed(2)),
          adChannelIds: Array.from(info.adChannelIds),
          dailySpend,
        };
      })
      .sort((a, b) => b.totalSpend - a.totalSpend);

    return {
      range,
      totals,
      users,
    };
  }

  async getAdSpendAdChannelsReport(
    payload: AdSpendReportRequestDto,
  ): Promise<AdSpendChannelsReportResponseDto> {
    const { range, dateList } = this.buildDateRange(payload);

    if (dateList.length === 0) {
      return {
        range,
        totals: [],
        adChannels: [],
      };
    }

    const { channelMap } = await this.fetchActiveUserChannels(
      payload.userIds,
      payload.adChannelIds,
    );

    if (channelMap.size === 0) {
      return {
        range,
        totals: dateList.map((date) => ({ date, spend: 0 })),
        adChannels: [],
      };
    }

    const channelEntries = Array.from(channelMap.entries());
    const adChannelIds = Array.from(
      new Set(channelEntries.map(([, info]) => info.adChannelId)),
    );

    const spendRows = await this.fetchSpendByAdChannels(
      range.fromDate,
      range.toDate,
      adChannelIds,
    );

    const totalsMap = new Map<string, number>();
    dateList.forEach((date) => totalsMap.set(date, 0));

    const channelDailyMap = new Map<string, Map<string, number>>();
    const channelTotalMap = new Map<string, number>();
    channelEntries.forEach(([key]) => {
      const daily = new Map<string, number>();
      dateList.forEach((date) => daily.set(date, 0));
      channelDailyMap.set(key, daily);
      channelTotalMap.set(key, 0);
    });

    const channelKeysByChannelId = new Map<string, string[]>();
    channelEntries.forEach(([key, info]) => {
      if (!channelKeysByChannelId.has(info.adChannelId)) {
        channelKeysByChannelId.set(info.adChannelId, []);
      }
      channelKeysByChannelId.get(info.adChannelId)!.push(key);
    });

    spendRows.forEach((row) => {
      const adChannelId = row.adChannelId?.toString();
      if (!adChannelId) {
        return;
      }
      const mappingKeys = channelKeysByChannelId.get(adChannelId);
      if (!mappingKeys || mappingKeys.length === 0) {
        return;
      }

      const normalizedDate =
        this.normalizeDateValue(row.date) || range.fromDate;
      if (!totalsMap.has(normalizedDate)) {
        return;
      }

      const spend = parseFloat(row.spend ?? "0") || 0;
      totalsMap.set(
        normalizedDate,
        (totalsMap.get(normalizedDate) ?? 0) + spend,
      );

      mappingKeys.forEach((key) => {
        const mapping = channelMap.get(key);
        const daily = channelDailyMap.get(key);
        if (!mapping || !daily) {
          return;
        }

        daily.set(normalizedDate, (daily.get(normalizedDate) ?? 0) + spend);
        channelTotalMap.set(key, (channelTotalMap.get(key) ?? 0) + spend);
      });
    });

    const totals = dateList.map((date) => ({
      date,
      spend: Number((totalsMap.get(date) ?? 0).toFixed(2)),
    }));

    const adChannels: AdSpendChannelSummaryDto[] = channelEntries
      .map(([key, info]) => ({
        adChannelId: info.adChannelId,
        userId: info.userId,
        userFullName: info.userFullName,
        adChannelName: info.adChannelName,
        adProviderId: info.adProviderId,
        totalSpend: Number((channelTotalMap.get(key) ?? 0).toFixed(2)),
        dailySpend: dateList.map((date) => ({
          date,
          spend: Number((channelDailyMap.get(key)?.get(date) ?? 0).toFixed(2)),
        })),
      }))
      .sort((a, b) => b.totalSpend - a.totalSpend);

    return {
      range,
      totals,
      adChannels,
    };
  }

  /**
   * Lấy dữ liệu daily revenue theo khoảng thời gian
   * Tổng hợp theo ngày với các field: spend, messaging, initiateCheckout, purchase
   */
  async getDailyRevenueReport(payload: AdSpendReportRequestDto): Promise<{
    range: AdSpendReportRangeDto;
    data: Array<{
      date: string;
      spend: number;
      messaging: number;
      initiateCheckout: number;
      purchase: number;
    }>;
  }> {
    const { range, dateList } = this.buildDateRange(payload);

    if (dateList.length === 0) {
      return {
        range,
        data: [],
      };
    }

    const effectiveAdChannelIds = await this.resolveEffectiveAdChannelIds();

    if (!effectiveAdChannelIds || effectiveAdChannelIds.length === 0) {
      return {
        range,
        data: dateList.map((date) => ({
          date,
          spend: 0,
          messaging: 0,
          initiateCheckout: 0,
          purchase: 0,
        })),
      };
    }

    // Filter adChannelIds nếu có trong payload
    const adChannelIds =
      payload.adChannelIds && payload.adChannelIds.length > 0
        ? payload.adChannelIds.filter((id) =>
            effectiveAdChannelIds.includes(id),
          )
        : effectiveAdChannelIds;

    if (adChannelIds.length === 0) {
      return {
        range,
        data: dateList.map((date) => ({
          date,
          spend: 0,
          messaging: 0,
          initiateCheckout: 0,
          purchase: 0,
        })),
      };
    }

    // Query dữ liệu từ ReportAdSpend với đầy đủ các field
    const results = await this.reportAdSpendRepo
      .createQueryBuilder("report")
      .select("DATE(report.dateStart)", "date")
      .addSelect("COALESCE(SUM(report.spend), 0)", "spend")
      .addSelect("COALESCE(SUM(report.messaging), 0)", "messaging")
      .addSelect(
        "COALESCE(SUM(report.initiateCheckout), 0)",
        "initiateCheckout",
      )
      .addSelect("COALESCE(SUM(report.purchase), 0)", "purchase")
      .where("DATE(report.dateStart) >= :fromDate", {
        fromDate: range.fromDate,
      })
      .andWhere("DATE(report.dateStart) <= :toDate", { toDate: range.toDate })
      .andWhere("report.adChannelId IN (:...adChannelIds)", { adChannelIds })
      .groupBy("DATE(report.dateStart)")
      .orderBy("DATE(report.dateStart)", "ASC")
      .getRawMany<{
        date: string;
        spend: string;
        messaging: string;
        initiateCheckout: string;
        purchase: string;
      }>();

    // Tạo map từ kết quả query
    const dataMap = new Map<
      string,
      {
        spend: number;
        messaging: number;
        initiateCheckout: number;
        purchase: number;
      }
    >();
    results.forEach((row) => {
      const normalizedDate = this.normalizeDateValue(row.date) || row.date;
      dataMap.set(normalizedDate, {
        spend: parseFloat(row.spend ?? "0") || 0,
        messaging: parseInt(row.messaging ?? "0", 10) || 0,
        initiateCheckout: parseInt(row.initiateCheckout ?? "0", 10) || 0,
        purchase: parseInt(row.purchase ?? "0", 10) || 0,
      });
    });

    // Tạo response với tất cả các ngày trong range
    const data = dateList.map((date) => {
      const row = dataMap.get(date);
      return {
        date,
        spend: row?.spend ?? 0,
        messaging: row?.messaging ?? 0,
        initiateCheckout: row?.initiateCheckout ?? 0,
        purchase: row?.purchase ?? 0,
      };
    });

    return {
      range,
      data,
    };
  }

  async updateAdSpendReport(userId: string): Promise<HttpResult> {
    try {
      await this.reportProducer.enqueueReportAutomation({
        trigger: "manually",
        userId,
      });
      return {
        success: true,
        message: "Report updated successfully",
      };
    } catch {
      return {
        success: false,
        message: "Failed to update report",
      };
    }
  }
}
