import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators";
import { Timezone } from "src/common/decorators/timezone.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import {
  AdSpendChannelsReportResponseDto,
  AdSpendReportRequestDto,
  AdSpendUsersReportResponseDto,
} from "../../application/dto/ad-spend-report.dto";
import { DailyRevenueResponseDto } from "../../application/dto/daily-revenue.dto";
import {
  TaskPerformanceRequestDto,
  TaskPerformanceResponseDto,
} from "../../application/dto/task-performance.dto";
import {
  TelesalesTaskStatisticRequestDto,
  TelesalesTaskStatisticResponseDto,
} from "../../application/dto/telesales-task-statistic.dto";
import {
  GetChannelsResponseDto,
  GetGroupsResponseDto,
  UserChatStatisticRequestDto,
  UserChatStatisticResponseDto,
} from "../../application/dto/user-chat-statistic.dto";
import { GetAdSpendChannelsReportUseCase } from "../../application/use-cases/report-ad-spend/get-ad-spend-channels-report.usecase";
import { GetAdSpendUsersReportUseCase } from "../../application/use-cases/report-ad-spend/get-ad-spend-users-report.usecase";
import { GetChannelsUseCase } from "../../application/use-cases/get-channels.usecase";
import { GetDailyRevenueReportUseCase } from "../../application/use-cases/report-ad-spend/get-daily-revenue-report.usecase";
import { GetDashboardDataUseCase } from "../../application/use-cases/report-ad-spend/get-dashboard-data.usecase";
import { GetGroupsUseCase } from "../../application/use-cases/get-groups.usecase";
import { GetStatisticUserChatUseCase } from "../../application/use-cases/get-statistic-user-chat.usecase";
import { GetTaskMarketingPerformanceUseCase } from "../../application/use-cases/report-task-performance/get-task-marketing-performance.usecase";
import { GetTaskPerformanceUseCase } from "../../application/use-cases/report-task-performance/get-task-performance.usecase";
import { GetTelesalesTaskStatisticUseCase } from "../../application/use-cases/get-telesales-task-statistic.usecase";
import { UpdateAdSpendReportUseCase } from "../../application/use-cases/update-ad-spend-report.usecase";

@UseGuards(JwtAuthGuard)
@Controller("report")
export class ReportController {
  constructor(
    private readonly getDashboardDataUseCase: GetDashboardDataUseCase,
    private readonly getAdSpendUsersReportUseCase: GetAdSpendUsersReportUseCase,
    private readonly getAdSpendChannelsReportUseCase: GetAdSpendChannelsReportUseCase,
    private readonly getDailyRevenueReportUseCase: GetDailyRevenueReportUseCase,
    private readonly updateAdSpendReportUseCase: UpdateAdSpendReportUseCase,
    private readonly getStatisticUserChatUseCase: GetStatisticUserChatUseCase,
    private readonly getGroupsUseCase: GetGroupsUseCase,
    private readonly getChannelsUseCase: GetChannelsUseCase,
    private readonly getTelesalesTaskStatisticUseCase: GetTelesalesTaskStatisticUseCase,
    private readonly getTaskPerformanceUseCase: GetTaskPerformanceUseCase,
    private readonly getTaskMarketingPerformanceUseCase: GetTaskMarketingPerformanceUseCase,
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
    return this.getDashboardDataUseCase.execute();
  }

  @Post("ad-spend")
  async getAdSpendReport(
    @Body() body: AdSpendReportRequestDto,
    @CurrentUserId() userId: string,
  ): Promise<AdSpendUsersReportResponseDto> {
    return this.getAdSpendUsersReportUseCase.execute(body, userId);
  }

  @Post("ad-spend/users")
  async getAdSpendByUsers(
    @Body() body: AdSpendReportRequestDto,
    @CurrentUserId() userId: string,
  ): Promise<AdSpendUsersReportResponseDto> {
    return this.getAdSpendUsersReportUseCase.execute(body, userId);
  }

  @Post("ad-spend/daily")
  async getAdSpendByDaily(
    @Body() body: AdSpendReportRequestDto,
    @CurrentUserId() userId: string,
  ): Promise<AdSpendUsersReportResponseDto> {
    return this.getAdSpendUsersReportUseCase.execute(body, userId);
  }

  @Post("ad-spend/channels")
  async getAdSpendByChannels(
    @Body() body: AdSpendReportRequestDto,
  ): Promise<AdSpendChannelsReportResponseDto> {
    return this.getAdSpendChannelsReportUseCase.execute(body);
  }

  @Post("ad-spend/update")
  async updateAdSpendReport(
    @CurrentUserId() userId: string,
  ): Promise<HttpResult> {
    return this.updateAdSpendReportUseCase.execute(userId);
  }

  /**
   * Lấy dữ liệu daily revenue theo khoảng thời gian
   * POST /report/ad-spend/daily-revenue
   */
  @Post("ad-spend/daily-revenue")
  async getDailyRevenueReport(
    @Body() body: AdSpendReportRequestDto,
    @CurrentUserId() userId: string,
    @Timezone() timezone: string,
  ): Promise<DailyRevenueResponseDto> {
    return this.getDailyRevenueReportUseCase.execute(body, userId, timezone);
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

  /**
   * Lấy danh sách groups mà user tham gia
   * GET /report/user-chat-statistic/groups
   */
  @Get("user-chat-statistic/groups")
  async getGroups(
    @CurrentUserId() currentUserId: string,
  ): Promise<GetGroupsResponseDto> {
    return this.getGroupsUseCase.execute(currentUserId);
  }

  /**
   * Lấy danh sách channels theo group
   * GET /report/user-chat-statistic/channels?groupId=xxx
   */
  @Get("user-chat-statistic/channels")
  async getChannels(
    @CurrentUserId() currentUserId: string,
    @Query("groupId") groupId?: string,
  ): Promise<GetChannelsResponseDto> {
    return this.getChannelsUseCase.execute(currentUserId, groupId);
  }

  /**
   * Lấy thống kê tác nghiệp telesales task theo group, flow và user
   * POST /report/sale/telesales-task
   */
  @Post("sale/telesales-task")
  async getTelesalesTaskStatistic(
    @Body() body: TelesalesTaskStatisticRequestDto,
  ): Promise<TelesalesTaskStatisticResponseDto> {
    return this.getTelesalesTaskStatisticUseCase.execute(body);
  }

  /**
   * Lấy báo cáo hiệu suất task theo user
   * POST /report/task-performance
   */
  @Post("task-performance")
  async getTaskPerformance(
    @CurrentUserId() currentUserId: string,
    @Body() body: TaskPerformanceRequestDto,
    @Timezone() timezone: string,
  ): Promise<TaskPerformanceResponseDto> {
    return this.getTaskPerformanceUseCase.execute(currentUserId, body, timezone);
  }

  /**
   * Lấy báo cáo dthu marketing theo user
   * POST /report/task-marketing
   */
  @Post("task-marketing")
  async getTaskMarketing(
    @CurrentUserId() currentUserId: string,
    @Body() body: TaskPerformanceRequestDto,
    @Timezone() timezone: string,
  ): Promise<TaskPerformanceResponseDto> {
    return this.getTaskMarketingPerformanceUseCase.execute(currentUserId, body, timezone);
  }
}
