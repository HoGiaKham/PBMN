import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { ReportService } from "./report.service";
import { AdSpendReportRequestDto, AdSpendReportResponseDto } from "./dto/ad-spend-report.dto";

@UseGuards(JwtAuthGuard)
@Controller("report")
export class ReportController {
  constructor(private readonly reportService: ReportService) {}

  /**
   * Lấy tổng spend cho dashboard (hôm nay, hôm qua, tuần trước)
   * GET /report/ad-spend/dashboard?adChannelIds=1,2,3
   */
  @Get("ad-spend/dashboard")
  async getDashboard(@Query("adChannelIds") adChannelIds?: string): Promise<{
    today: number;
    yesterday: number;
    lastWeek: number;
  }> {
    const ids = adChannelIds
      ? adChannelIds
          .split(",")
          .map((id) => parseInt(id.trim(), 10))
          .filter((id) => !isNaN(id))
      : undefined;
    return this.reportService.getDashboardData(ids);
  }

  @Post("ad-spend")
  async getAdSpendReport(
    @Body() body: AdSpendReportRequestDto,
  ): Promise<AdSpendReportResponseDto> {
    return this.reportService.getAdSpendReport(body);
  }
}
