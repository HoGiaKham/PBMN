import { Injectable } from "@nestjs/common";
import {
  AdSpendReportRequestDto,
  AdSpendChannelsReportResponseDto,
  AdSpendChannelSummaryDto,
} from "../dto/ad-spend-report.dto";
import { ReportHelperService } from "../services/report-helper.service";

@Injectable()
export class GetAdSpendChannelsReportUseCase {
  constructor(private readonly reportHelperService: ReportHelperService) {}

  async execute(
    payload: AdSpendReportRequestDto,
  ): Promise<AdSpendChannelsReportResponseDto> {
    const { range, dateList } =
      this.reportHelperService.buildDateRange(payload);

    if (dateList.length === 0) {
      return {
        range,
        totals: [],
        adChannels: [],
      };
    }

    const { channelMap } =
      await this.reportHelperService.fetchActiveUserChannels(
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

    const spendRows = await this.reportHelperService.fetchSpendByAdChannels(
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
        this.reportHelperService.normalizeDateValue(row.date) ||
        range.fromDate;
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
}

