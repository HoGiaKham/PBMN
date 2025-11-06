import {
  Controller,
  Get,
  Query,
  UseGuards,
  ParseIntPipe,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { ReportService } from "./report.service";
import {
  UserSpendSummaryDto,
  UserSpendDetailDto,
  UserSpendSummaryWithDailyDto,
  UserSpendDetailWithDailyResponseDto,
} from "./dto/user-spend.dto";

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

  /**
   * Lấy danh sách users với tổng spend hoặc chi tiết 1 user
   * GET /report/user-spend?mode=summary - Lấy danh sách tất cả users
   * GET /report/user-spend?mode=detail&userId=1 - Lấy chi tiết 1 user
   */
  @Get("user-spend")
  async getUserSpend(
    @Query("mode") mode?: string,
    @Query("userId") userId?: string,
  ): Promise<UserSpendSummaryDto[] | UserSpendDetailDto> {
    if (mode === "detail" && userId) {
      const userIdNum = parseInt(userId, 10);
      if (isNaN(userIdNum)) {
        throw new Error("Invalid userId");
      }
      const result = await this.reportService.getUserSpendDetail(userIdNum);
      if (!result) {
        throw new Error("User not found");
      }
      return result;
    }

    // Default: summary mode
    return this.reportService.getUserSpendSummary();
  }

  /**
   * Lấy danh sách users với tổng spend và breakdown theo ngày
   * GET /report/user-spend/daily?fromDate=2024-01-01&toDate=2024-01-31&adChannelIds=1,2,3
   */
  @Get("user-spend/daily")
  async getUserSpendDaily(
    @Query("fromDate") fromDate: string,
    @Query("toDate") toDate: string,
    @Query("adChannelIds") adChannelIds?: string,
  ): Promise<UserSpendSummaryWithDailyDto[]> {
    const from = new Date(fromDate);
    const to = new Date(toDate);
    const ids = adChannelIds
      ? adChannelIds
          .split(",")
          .map((id) => parseInt(id.trim(), 10))
          .filter((id) => !isNaN(id))
      : undefined;
    return this.reportService.getUserSpendSummaryWithDaily(from, to, ids);
  }

  /**
   * Lấy chi tiết spend của 1 user với breakdown theo account và ngày
   * GET /report/user-spend/daily/detail?userId=1&fromDate=2024-01-01&toDate=2024-01-31&adChannelIds=1,2,3
   */
  @Get("user-spend/daily/detail")
  async getUserSpendDailyDetail(
    @Query("userId", ParseIntPipe) userId: number,
    @Query("fromDate") fromDate: string,
    @Query("toDate") toDate: string,
    @Query("adChannelIds") adChannelIds?: string,
  ): Promise<UserSpendDetailWithDailyResponseDto> {
    const from = new Date(fromDate);
    const to = new Date(toDate);
    const ids = adChannelIds
      ? adChannelIds
          .split(",")
          .map((id) => parseInt(id.trim(), 10))
          .filter((id) => !isNaN(id))
      : undefined;
    const data = await this.reportService.getUserSpendDetailWithDaily(
      userId,
      from,
      to,
      ids,
    );

    return {
      success: data !== null,
      data,
      message: data === null ? "User not found" : undefined,
    };
  }
}
