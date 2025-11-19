import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { BulkUpdateTelesalesTaskActivityDto } from "./dto/bulk-update-telesales-task-activity.dto";
import { CreateTelesalesTaskActivityDto } from "./dto/create-telesales-task-activity.dto";
import { TelesalesTaskActivityEntity } from "./entities/telesales-task-activity.entity";
import { TelesalesTaskActivityService } from "./telesales-task-activity.service";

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
   * Xóa activity
   * DELETE /telesales-task-activity/:id
   */
  @Delete(":id")
  async delete(@Param("id") id: string): Promise<{ success: boolean }> {
    await this.activityService.delete(id);
    return { success: true };
  }
}
