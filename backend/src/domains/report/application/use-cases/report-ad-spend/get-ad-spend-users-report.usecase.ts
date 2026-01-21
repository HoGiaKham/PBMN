import { Inject, Injectable } from "@nestjs/common";
import { IUserRepository } from "src/domains/users/domain/repositories/user.repository.interface";
import { UserRepositoryToken } from "src/shared/tokens/di.tokens";
import { PERMISSIONS } from "src/shared/value-objects/permission.contants";
import {
  AdSpendReportRequestDto,
  AdSpendUsersReportResponseDto,
  AdSpendUserSummaryDto,
} from "../../dto/ad-spend-report.dto";
import { ReportHelperService } from "./report-helper.service";

@Injectable()
export class GetAdSpendUsersReportUseCase {
  constructor(
    private readonly reportHelperService: ReportHelperService,
    @Inject(UserRepositoryToken)
    private readonly userRepository: IUserRepository,
  ) { }

  async execute(
    payload: AdSpendReportRequestDto,
    userId: string,
  ): Promise<AdSpendUsersReportResponseDto> {
    const hasPermission = await this.userRepository.hasPermission(userId, PERMISSIONS.ADMIN_SYSTEM);

    const { range, dateList } = this.reportHelperService.buildDateRange(payload);

    if (dateList.length === 0) {
      return {
        range,
        totals: [],
        users: [],
      };
    }

    // Nếu không có permission, chỉ lấy dữ liệu của user đang login
    // Nếu có permission, lấy theo payload.userIds (có thể là tất cả hoặc filter)
    const userIdsToFetch = hasPermission ? payload.userIds : [userId];

    const { userMap, channelMap } =
      await this.reportHelperService.fetchActiveUserChannels(
        userIdsToFetch,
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

    const spendRows = await this.reportHelperService.fetchSpendByAdChannels(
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
        this.reportHelperService.normalizeDateValue(row.date) || range.fromDate;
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
}
