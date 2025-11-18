import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { TelesalesTaskActivityService } from "./telesales-task-activity.service";
import { CreateTelesalesTaskActivityDto } from "./dto/create-telesales-task-activity.dto";
import { UpdateTelesalesTaskActivityDto } from "./dto/update-telesales-task-activity.dto";
import { BulkUpdateTelesalesTaskActivityDto } from "./dto/bulk-update-telesales-task-activity.dto";
import { TelesalesTaskActivityEntity } from "./entities/telesales-task-activity.entity";

@Controller("telesales-task-activity")
@UseGuards(JwtAuthGuard)
export class TelesalesTaskActivityController {
  constructor(private readonly activityService: TelesalesTaskActivityService) {}

  /**
   * Lấy tất cả activities
   * GET /telesales-task-activity
   */
  @Get()
  async findAll(): Promise<TelesalesTaskActivityEntity[]> {
    return this.activityService.findAll();
  }

  /**
   * Lấy activities theo fromStatusId
   * GET /telesales-task-activity/from-status/:fromStatusId
   */
  @Get("from-status/:fromStatusId")
  async findByFromStatusId(
    @Param("fromStatusId") fromStatusId: string,
  ): Promise<TelesalesTaskActivityEntity[]> {
    const normalized =
      !fromStatusId || fromStatusId === "null" ? null : fromStatusId;
    return this.activityService.findByFromStatusId(normalized);
  }

  /**
   * Tạo activity mới
   * POST /telesales-task-activity
   */
  @Post()
  async create(
    @Body() dto: CreateTelesalesTaskActivityDto,
  ): Promise<TelesalesTaskActivityEntity> {
    return this.activityService.create(dto);
  }

  /**
   * Bulk update activities - đặt trước route dynamic ":id" để tránh conflict
   * PUT /telesales-task-activity/bulk
   */
  @Put("bulk")
  async bulkUpdate(
    @Body() dto: BulkUpdateTelesalesTaskActivityDto,
  ): Promise<TelesalesTaskActivityEntity[]> {
    return this.activityService.bulkUpdate(dto.activities);
  }

  /**
   * Cập nhật activity
   * PUT /telesales-task-activity/:id
   */
  @Put(":id")
  async update(
    @Param("id") id: string,
    @Body() dto: UpdateTelesalesTaskActivityDto,
  ): Promise<TelesalesTaskActivityEntity> {
    return this.activityService.update(id, dto);
  }

  /**
   * Xóa activity
   * DELETE /telesales-task-activity/:id
   */
  @Delete(":id")
  async delete(@Param("id") id: string): Promise<{ success: boolean }> {
    await this.activityService.delete(id);
    return { success: true };
  }

  /**
   * Lấy danh sách trạng thái có thể chuyển tiếp (có cache)
   * GET /telesales-task-activity/next-statuses?fromStatusId=<uuid|null>
   */
  @Get("next-statuses")
  async getNextStatuses(
    @Query("fromStatusId") fromStatusId?: string,
  ): Promise<TelesalesTaskActivityEntity[]> {
    const normalized =
      !fromStatusId || fromStatusId === "null" ? null : fromStatusId;
    return this.activityService.getNextStatuses(normalized);
  }

  /**
   * Lấy activity theo ID
   * GET /telesales-task-activity/:id
   */
  @Get(":id")
  async findById(
    @Param("id") id: string,
  ): Promise<TelesalesTaskActivityEntity> {
    return this.activityService.findById(id);
  }
}
