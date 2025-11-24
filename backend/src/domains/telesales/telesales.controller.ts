import { Body, Controller, Get, Param, Post, Put, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { TelesalesService } from "./telesales.service";
import { SearchTelesalesTaskDto } from "./dto/search-telesales-task.dto";
import { CreateTelesalesTaskDto } from "./dto/create-telesales-task.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { TelesalesTaskEntity } from "./entities/telesales-task.entity";
import { UpdateTelesalesTaskDto } from "./dto/update-telesales-task.dto";
import { UpdateTaskStatusDto } from "./dto/update-task-status.dto";
import { AddTaskNoteDto } from "./dto/add-task-note.dto";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { TelesalesUserSettingsResponseDto } from "./dto/telesales-user-settings-response.dto";
import { TaskStatisticsResponseDto } from "./dto/task-statistics-response.dto";
import { LookupCustomerDto } from "./dto/lookup-customer.dto";

@Controller("telesales")
@UseGuards(JwtAuthGuard)
export class TelesalesController {
  constructor(private readonly telesalesService: TelesalesService) { }

  /**
   * Tạo task mới
   * POST /telesales
   */
  @Post()
  async createTask(
    @CurrentUserId() userId: string,
    @Body() dto: CreateTelesalesTaskDto,
  ): Promise<TelesalesTaskEntity> {
    return this.telesalesService.createTask(dto, userId);
  }

  /**
   * Search tasks với các filter
   * GET /telesales?phone=...&status=...&assignedUserId=...&adsUserId=...&page=...&limit=...
   */
  @Get()
  async searchTasks(
    @CurrentUserId() userId: string,
    @Query() dto: SearchTelesalesTaskDto,
  ): Promise<PaginatedResult<TelesalesTaskEntity>> {
    return this.telesalesService.searchTasks(userId, dto);
  }

  /**
   * Lấy settings cho user hiện tại
   * GET /telesales/settings
   * Phải đặt trước route :id để tránh conflict
   */
  @Get("settings")
  async getUserSettings(
    @CurrentUserId() userId: string,
  ): Promise<TelesalesUserSettingsResponseDto> {
    return this.telesalesService.getUserSettings(userId);
  }

  /**
   * Lấy thống kê số lượng task theo status
   * GET /telesales/statistics
   */
  @Get("statistics")
  async getTaskStatistics(
    @CurrentUserId() userId: string,
  ): Promise<TaskStatisticsResponseDto> {
    return this.telesalesService.getTaskStatistics(userId);
  }

  /**
   * Tra cứu customer và tasks
   * GET /telesales/lookup-customer?customerId=...&psid=...&conversationId=...&phone=...
   * Phải đặt trước route :id để tránh conflict
   */
  @Get("lookup-customer")
  async lookupCustomerAndTasks(@Query() dto: LookupCustomerDto) {
    return this.telesalesService.lookupCustomerAndTasks(dto);
  }

  /**
   * Xem chi tiết task
   * GET /telesales/:id
   */
  @Get(":id")
  async findTaskById(@Param("id") id: string): Promise<TelesalesTaskEntity> {
    return this.telesalesService.findTaskById(id);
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
    return this.telesalesService.updateTask(id, dto, userId);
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
    return this.telesalesService.updateTaskStatus(id, dto, userId);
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
    return this.telesalesService.addTaskNote(id, dto, userId);
  }

  /**
   * Lấy lịch sử xử lý của task
   * GET /telesales/:id/logs
   */
  @Get(":id/logs")
  async getTaskLogs(@Param("id") id: string) {
    return this.telesalesService.getTaskLogs(id);
  }
}
