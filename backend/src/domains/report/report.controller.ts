import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { ReportService } from "./report.service";
import {
  AdSpendReportRequestDto,
  AdSpendUsersReportResponseDto,
  AdSpendChannelsReportResponseDto,
} from "./dto/ad-spend-report.dto";

@UseGuards(JwtAuthGuard)
@Controller("report")
export class ReportController {
  constructor(private readonly reportService: ReportService) {}

  /**
   * Lấy tổng spend cho dashboard (hôm nay, hôm qua, tuần này/tháng này và kỳ trước)
   * POST /report/ad-spend/dashboard
   */
  @Post("ad-spend/dashboard")
  async getDashboard(
    @Body() payload: AdSpendReportRequestDto,
  ): Promise<{
    today: number
    yesterday: number
    thisWeek: number
    previousWeek: number
    thisMonth: number
    previousMonth: number
  }> {
    return this.reportService.getDashboardData(payload);
  }

  @Post("ad-spend")
  async getAdSpendReport(
    @Body() body: AdSpendReportRequestDto,
  ): Promise<AdSpendUsersReportResponseDto> {
    return this.reportService.getAdSpendUsersReport(body);
  }

  @Post("ad-spend/users")
  async getAdSpendByUsers(
    @Body() body: AdSpendReportRequestDto,
  ): Promise<AdSpendUsersReportResponseDto> {
    return this.reportService.getAdSpendUsersReport(body);
  }

  @Post("ad-spend/channels")
  async getAdSpendByChannels(
    @Body() body: AdSpendReportRequestDto,
  ): Promise<AdSpendChannelsReportResponseDto> {
    return this.reportService.getAdSpendAdChannelsReport(body);
  }
}
