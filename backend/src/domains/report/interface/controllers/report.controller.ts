import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import {
  AdSpendChannelsReportResponseDto,
  AdSpendReportRequestDto,
  AdSpendUsersReportResponseDto,
} from "../../application/dto/ad-spend-report.dto";
import { DailyRevenueResponseDto } from "../../application/dto/daily-revenue.dto";
import { ReportService } from "../../report.service";
import { CurrentUserId } from "src/common/decorators";
import { GetStatisticUserChatUseCase } from "../../application/use-cases/get-statistic-user-chat.usecase";
import {
  UserChatStatisticRequestDto,
  UserChatStatisticResponseDto,
} from "../../application/dto/user-chat-statistic.dto";

@UseGuards(JwtAuthGuard)
@Controller("report")
export class ReportController {
  constructor(
    private readonly reportService: ReportService,
    private readonly getStatisticUserChatUseCase: GetStatisticUserChatUseCase,
  ) {}

  /**
   * Lấy tổng spend cho dashboard (hôm nay, hôm qua, tuần này/tháng này và kỳ trước)
   * POST /report/ad-spend/dashboard
   */
  @Post("ad-spend/dashboard")
  async getDashboard(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    @Body() payload: AdSpendReportRequestDto,
  ): Promise<{
    today: number;
    yesterday: number;
    thisWeek: number;
    previousWeek: number;
    thisMonth: number;
    previousMonth: number;
  }> {
    return this.reportService.getDashboardData();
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

  @Post("ad-spend/update")
  async updateAdSpendReport(
    @CurrentUserId() userId: string,
  ): Promise<HttpResult> {
    return this.reportService.updateAdSpendReport(userId);
  }

  /**
   * Lấy dữ liệu daily revenue theo khoảng thời gian
   * POST /report/ad-spend/daily-revenue
   */
  @Post("ad-spend/daily-revenue")
  async getDailyRevenueReport(
    @Body() body: AdSpendReportRequestDto,
  ): Promise<DailyRevenueResponseDto> {
    return this.reportService.getDailyRevenueReport(body);
  }

  /**
   * Lấy thống kê số tin nhắn theo user
   * POST /report/user-chat-statistic
   */
  @Post("user-chat-statistic")
  async getStatisticUserChat(
    @CurrentUserId() currentUserId: string,
    @Body() body: UserChatStatisticRequestDto,
  ): Promise<UserChatStatisticResponseDto> {
    return this.getStatisticUserChatUseCase.execute(currentUserId, body);
  }
}
