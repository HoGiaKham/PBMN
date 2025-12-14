import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ReportAdSpend } from "../../domain/entities/report-ad-spend.entity";
import { AccountAdChannel } from "src/domains/channels/domain/entities/account-ad-channel.entity";
import { formatDateToYMD } from "src/common/helper/date-time.helper";
import { AccountAdChannelRole } from "src/domains/channels/types/enums/account-ad-channel-role.enum";

@Injectable()
export class GetDashboardDataUseCase {
  constructor(
    @InjectRepository(ReportAdSpend)
    private readonly reportAdSpendRepo: Repository<ReportAdSpend>,
    @InjectRepository(AccountAdChannel)
    private readonly accountAdChannelRepo: Repository<AccountAdChannel>,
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

  async execute(): Promise<{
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
}
