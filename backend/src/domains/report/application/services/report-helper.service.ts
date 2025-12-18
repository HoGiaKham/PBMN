import { Injectable, BadRequestException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AccountAdChannel } from "src/domains/channels/domain/entities/account-ad-channel.entity";
import { ReportAdSpend } from "../../domain/entities/report-ad-spend.entity";
import { AccountAdChannelRole } from "src/domains/channels/application/shared/types/enums/account-ad-channel-role.enum";
import { formatDateToYMD } from "src/common/helper/date-time.helper";
import { AdSpendReportRangeDto } from "../dto/ad-spend-report.dto";

@Injectable()
export class ReportHelperService {
  constructor(
    @InjectRepository(AccountAdChannel)
    private readonly accountAdChannelRepo: Repository<AccountAdChannel>,
    @InjectRepository(ReportAdSpend)
    private readonly reportAdSpendRepo: Repository<ReportAdSpend>,
  ) {}

  async resolveEffectiveAdChannelIds(): Promise<string[] | undefined> {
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

  buildDateRange(payload: {
    fromDate: string;
    toDate: string;
  }): {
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

  normalizeDateValue(value: string | Date): string {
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

  async fetchActiveUserChannels(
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

  async fetchSpendByAdChannels(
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
}

