import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ReportAdSpend } from "./entities/report-ad-spend.entity";

@Injectable()
export class ReportService {
  constructor(
    @InjectRepository(ReportAdSpend)
    private readonly reportAdSpendRepo: Repository<ReportAdSpend>,
  ) {}

  /**
   * Lấy tổng spend hôm nay
   */
  async getTodayTotal(): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const result = await this.reportAdSpendRepo
      .createQueryBuilder("report")
      .select("SUM(report.spend)", "total")
      .where("DATE(report.dateStart) = DATE(:today)", { today })
      .andWhere("DATE(report.dateStop) = DATE(:today)", { today })
      .getRawOne();

    return parseFloat(result?.total || "0");
  }

  /**
   * Lấy tổng spend hôm qua
   */
  async getYesterdayTotal(): Promise<number> {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);

    const result = await this.reportAdSpendRepo
      .createQueryBuilder("report")
      .select("SUM(report.spend)", "total")
      .where("DATE(report.dateStart) = DATE(:yesterday)", { yesterday })
      .andWhere("DATE(report.dateStop) = DATE(:yesterday)", { yesterday })
      .getRawOne();

    return parseFloat(result?.total || "0");
  }

  /**
   * Lấy tổng spend tuần trước (Thứ 2 đến Chủ nhật)
   */
  async getLastWeekTotal(): Promise<number> {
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

    const result = await this.reportAdSpendRepo
      .createQueryBuilder("report")
      .select("SUM(report.spend)", "total")
      .where("DATE(report.dateStart) >= DATE(:lastMonday)", {
        lastMonday,
      })
      .andWhere("DATE(report.dateStop) <= DATE(:lastSunday)", {
        lastSunday,
      })
      .getRawOne();

    return parseFloat(result?.total || "0");
  }

  /**
   * Lấy tổng spend cho dashboard (hôm nay, hôm qua, tuần trước)
   */
  async getDashboardData(): Promise<{
    today: number;
    yesterday: number;
    lastWeek: number;
  }> {
    const [today, yesterday, lastWeek] = await Promise.all([
      this.getTodayTotal(),
      this.getYesterdayTotal(),
      this.getLastWeekTotal(),
    ]);

    return {
      today,
      yesterday,
      lastWeek,
    };
  }
}
