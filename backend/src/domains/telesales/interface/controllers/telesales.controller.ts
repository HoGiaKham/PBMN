import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CreateTelesalesTaskUseCase } from "../../application/use-cases/create-telesales-task.usecase";
import { FindTelesalesTasksUseCase } from "../../application/use-cases/find-telesales-tasks.usecase";
import { FindTelesalesTasksByMarketingUseCase } from "../../application/use-cases/find-telesales-tasks-by-marketing.usecase";
import { UpdateTelesalesTaskUseCase } from "../../application/use-cases/update-telesales-task.usecase";
import { UpdateTelesalesTaskStatusUseCase } from "../../application/use-cases/update-telesales-task-status.usecase";
import { CreateTelesalesTaskNoteUseCase } from "../../application/use-cases/create-telesales-task-note.usecase";
import { FindTelesalesTaskByIdUseCase } from "../../application/use-cases/find-telesales-task-by-id.usecase";
import { FindTelesalesTaskLogsUseCase } from "../../application/use-cases/find-telesales-task-logs.usecase";
import { LookupTelesalesTaskUseCase } from "../../application/use-cases/lookup-telesales-task.usecase";
import { GetTelesalesUserSettingsUseCase } from "../../application/use-cases/get-telesales-user-settings.usecase";
import { GetTelesalesTaskStatisticsUseCase } from "../../application/use-cases/get-telesales-task-statistics.usecase";
import { ExecuteScheduledActionImmediatelyUseCase } from "../../application/use-cases/execute-scheduled-action-immediately.usecase";
import { RescheduleScheduledActionUseCase } from "../../application/use-cases/reschedule-scheduled-action.usecase";
import { UpdateTelesalesTaskByOrderUseCase } from "../../application/use-cases/update-telesales-task-by-order.usecase";
import { RevertTelesalesTaskToPreviousStatusUseCase } from "../../application/use-cases/revert-telesales-task-to-previous-status.usecase";
import { FindUserRecentActivitiesUseCase } from "../../application/use-cases/find-user-recent-activities.usecase";
import { FindTelesalesTasksDto } from "../../application/dto/find-telesales-tasks.dto";
import { CreateTelesalesTaskDto } from "../../application/dto/create-telesales-task.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { UpdateTelesalesTaskDto } from "../../application/dto/update-telesales-task.dto";
import { UpdateTaskStatusDto } from "../../application/dto/update-task-status.dto";
import { AddTaskNoteDto } from "../../application/dto/add-task-note.dto";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { TelesalesUserSettingsResponseDto } from "../../application/dto/telesales-user-settings-response.dto";
import { TaskStatisticsResponseDto } from "../../application/dto/task-statistics-response.dto";
import { LookupCustomerDto } from "../../application/dto/lookup-customer.dto";
import { ExecuteScheduledActionImmediatelyDto } from "../../application/dto/execute-scheduled-action-immediately.dto";
import { RescheduleScheduledActionDto } from "../../application/dto/reschedule-scheduled-action.dto";
import { UpdateTelesalesByOrderDto } from "../../application/dto/update-telesales-by-order.dto";
import { DeleteTelesalesTasksDto } from "../../application/dto/delete-telesales-tasks.dto";
import { DeleteTelesalesTasksUseCase } from "../../application/use-cases/delete-telesales-tasks.usecase";
import { GetUserChannelsAndFlowDataUseCase } from "../../application/use-cases/get-user-channels-and-flow-data.usecase";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { Timezone } from "src/common/decorators/timezone.decorator";

@Controller("telesales")
@UseGuards(JwtAuthGuard)
export class TelesalesController {
  constructor(
    private readonly taskCreationUseCase: CreateTelesalesTaskUseCase,
    private readonly taskFindUseCase: FindTelesalesTasksUseCase,
    private readonly taskFindByMarketingUseCase: FindTelesalesTasksByMarketingUseCase,
    private readonly taskUpdateUseCase: UpdateTelesalesTaskUseCase,
    private readonly taskStatusUpdateUseCase: UpdateTelesalesTaskStatusUseCase,
    private readonly taskNoteUseCase: CreateTelesalesTaskNoteUseCase,
    private readonly findTaskByIdUseCase: FindTelesalesTaskByIdUseCase,
    private readonly findTaskLogsUseCase: FindTelesalesTaskLogsUseCase,
    private readonly taskLookupUseCase: LookupTelesalesTaskUseCase,
    private readonly userSettingsUseCase: GetTelesalesUserSettingsUseCase,
    private readonly taskStatisticsUseCase: GetTelesalesTaskStatisticsUseCase,
    private readonly executeScheduledActionImmediatelyUseCase: ExecuteScheduledActionImmediatelyUseCase,
    private readonly rescheduleScheduledActionUseCase: RescheduleScheduledActionUseCase,
    private readonly updateTelesalesTaskByOrderUseCase: UpdateTelesalesTaskByOrderUseCase,
    private readonly revertToPreviousStatusUseCase: RevertTelesalesTaskToPreviousStatusUseCase,
    private readonly findUserRecentActivitiesUseCase: FindUserRecentActivitiesUseCase,
    private readonly deleteTelesalesTasksUseCase: DeleteTelesalesTasksUseCase,
    private readonly getUserChannelsAndFlowDataUseCase: GetUserChannelsAndFlowDataUseCase,
  ) { }

  /**
   * Tạo task mới
   * POST /telesales
   */
  @Post()
  async createTask(
    @CurrentUserId() userId: string,
    @Body() dto: CreateTelesalesTaskDto,
  ): Promise<TelesalesTaskEntity> {
    return this.taskCreationUseCase.execute(dto, userId);
  }

  /**
   * Search tasks với các filter
   * GET /telesales?phone=...&status=...&assignedUserId=...&adsUserId=...&page=...&limit=...
   */
  @Get()
  async searchTasks(
    @CurrentUserId() userId: string,
    @Query() dto: FindTelesalesTasksDto,
    @Timezone() timezone: string,
  ): Promise<PaginatedResult<TelesalesTaskEntity>> {
    return this.taskFindUseCase.execute(userId, dto, timezone);
  }

  /**
   * Lấy settings cho user hiện tại
   * GET /telesales/settings
   * Phải đặt trước route :id để tránh conflict
   */
  @Get("settings")
  async getUserSettings(
    @CurrentUserId() userId: string,
    @Query("skipProducts") skipProducts?: string,
  ): Promise<TelesalesUserSettingsResponseDto> {
    const skipProductsFlag = skipProducts === "true";
    return this.userSettingsUseCase.execute(userId, skipProductsFlag);
  }

  /**
   * Lấy channels và flow_data của user hiện tại (cho marketing page)
   * GET /telesales/marketing/channels-and-flow-data
   */
  @Get("marketing/channels-and-flow-data")
  async getUserChannelsAndFlowData(@CurrentUserId() userId: string) {
    return this.getUserChannelsAndFlowDataUseCase.execute(userId);
  }

  /**
   * Search tasks cho marketing page với filter theo adsUserId
   * GET /telesales/marketing?phone=...&status=...&page=...&limit=...
   */
  @Get("marketing")
  async searchMarketingTasks(
    @CurrentUserId() userId: string,
    @Query() dto: FindTelesalesTasksDto,
  ): Promise<PaginatedResult<TelesalesTaskEntity>> {
    return this.taskFindByMarketingUseCase.execute(userId, dto);
  }

  /**
   * Lấy hoạt động gần đây của user hiện tại
   * GET /telesales/recent-activities
   * Phải đặt trước route :id để tránh conflict
   */
  @Get("recent-activities")
  async getRecentActivities(
    @CurrentUserId() userId: string,
    @Query("limit") limit?: string,
  ) {
    const limitNumber = limit ? parseInt(limit, 10) : 20;
    return this.findUserRecentActivitiesUseCase.execute(userId, limitNumber);
  }

  /**
   * Lấy thống kê số lượng task theo status
   * GET /telesales/statistics
   */
  @Get("statistics")
  async getTaskStatistics(
    @CurrentUserId() userId: string,
  ): Promise<TaskStatisticsResponseDto> {
    return this.taskStatisticsUseCase.execute(userId);
  }

  /**
   * Tra cứu customer và tasks
   * POST /telesales/lookup-customer
   * Phải đặt trước route :id để tránh conflict
   */
  @Post("lookup-customer")
  async lookupCustomerAndTasks(@Body() dto: LookupCustomerDto) {
    return this.taskLookupUseCase.execute(dto);
  }

  /**
   * Xem chi tiết task
   * GET /telesales/:id
   */
  @Get(":id")
  async findTaskById(@Param("id") id: string): Promise<TelesalesTaskEntity> {
    return this.findTaskByIdUseCase.execute(id);
  }

  /**
   * Cập nhật thông tin task (ví dụ đổi người đảm nhận)
   * PUT /telesales/:id
   */
  @Put(":id")
  async updateTask(
    @Param("id") id: string,
    @CurrentUserId() userId: string,
    @Body() dto: UpdateTelesalesTaskDto,
  ): Promise<TelesalesTaskEntity> {
    return this.taskUpdateUseCase.execute(id, dto, userId);
  }

  /**
   * Cập nhật trạng thái task
   * PUT /telesales/:id/status
   */
  @Put(":id/status")
  async updateStatus(
    @Param("id") id: string,
    @CurrentUserId() userId: string,
    @Body() dto: UpdateTaskStatusDto,
  ): Promise<TelesalesTaskEntity> {
    return this.taskStatusUpdateUseCase.execute(id, dto, userId);
  }

  /**
   * Thêm ghi chú cho task
   * PUT /telesales/:id/note
   */
  @Put(":id/note")
  async addNote(
    @Param("id") id: string,
    @CurrentUserId() userId: string,
    @Body() dto: AddTaskNoteDto,
  ): Promise<TelesalesTaskEntity> {
    return this.taskNoteUseCase.execute(id, dto, userId);
  }

  /**
   * Lấy lịch sử xử lý của task
   * GET /telesales/:id/logs
   */
  @Get(":id/logs")
  async getTaskLogs(@Param("id") id: string) {
    return this.findTaskLogsUseCase.execute(id);
  }

  /**
   * Thực thi scheduled action ngay lập tức
   * POST /telesales/:id/execute-scheduled-action
   */
  @Post(":id/execute-scheduled-action")
  async executeScheduledActionImmediately(
    @Param("id") taskId: string,
    @CurrentUserId() userId: string,
    @Body() dto: Omit<ExecuteScheduledActionImmediatelyDto, "taskId">,
  ): Promise<TelesalesTaskEntity> {
    return this.executeScheduledActionImmediatelyUseCase.execute(
      { ...dto, taskId },
      userId,
    );
  }

  /**
   * Reschedule scheduled action với delay mới
   * POST /telesales/:id/reschedule-scheduled-action
   */
  @Post(":id/reschedule-scheduled-action")
  async rescheduleScheduledAction(
    @Param("id") taskId: string,
    @Body() dto: RescheduleScheduledActionDto,
  ): Promise<TelesalesTaskEntity> {
    return this.rescheduleScheduledActionUseCase.execute(taskId, dto);
  }

  /**
   * Update telesales task by order
   * POST /telesales/update-by-order
   */
  @Post("update-by-order")
  async updateTelesalesByOrder(
    @CurrentUserId() userId: string,
    @Body() dto: UpdateTelesalesByOrderDto,
  ): Promise<HttpResult> {
    return this.updateTelesalesTaskByOrderUseCase.execute(userId, dto);
  }

  /**
   * Back về trạng thái trước đó
   * POST /telesales/:id/revert-status
   */
  @Post(":id/revert-status")
  async revertToPreviousStatus(
    @Param("id") taskId: string,
    @CurrentUserId() userId: string,
  ): Promise<TelesalesTaskEntity> {
    return this.revertToPreviousStatusUseCase.execute(taskId, userId);
  }

  /**
   * Xóa nhiều tasks cùng lúc
   * DELETE /telesales/batch
   */
  @Post("batch/delete")
  async deleteTasks(
    @CurrentUserId() userId: string,
    @Body() dto: DeleteTelesalesTasksDto,
  ): Promise<HttpResult> {
    return this.deleteTelesalesTasksUseCase.execute(dto, userId);
  }
}
