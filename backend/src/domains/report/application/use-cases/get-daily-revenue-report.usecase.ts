import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ReportAdSpend } from "../../domain/entities/report-ad-spend.entity";
import { AdSpendReportRequestDto } from "../dto/ad-spend-report.dto";
import { DailyRevenueResponseDto } from "../dto/daily-revenue.dto";
import { ReportHelperService } from "../services/report-helper.service";

@Injectable()
export class GetDailyRevenueReportUseCase {
  constructor(
    @InjectRepository(ReportAdSpend)
    private readonly reportAdSpendRepo: Repository<ReportAdSpend>,
    private readonly reportHelperService: ReportHelperService,
  ) {}

  async execute(
    payload: AdSpendReportRequestDto,
  ): Promise<DailyRevenueResponseDto> {
    const { range, dateList } =
      this.reportHelperService.buildDateRange(payload);

    if (dateList.length === 0) {
      return {
        range,
        data: [],
      };
    }

    const effectiveAdChannelIds =
      await this.reportHelperService.resolveEffectiveAdChannelIds();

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
      const normalizedDate =
        this.reportHelperService.normalizeDateValue(row.date) || row.date;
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
}

