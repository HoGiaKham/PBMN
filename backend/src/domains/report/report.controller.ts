import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { ReportService } from "./report.service";
import { AdSpendReportRequestDto, AdSpendReportResponseDto } from "./dto/ad-spend-report.dto";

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
  ): Promise<AdSpendReportResponseDto> {
    return this.reportService.getAdSpendReport(body);
  }
}
