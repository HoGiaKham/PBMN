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
import { BulkUpdateTelesalesTaskActivityDto } from "../../application/dto/bulk-update-telesales-task-activity.dto";
import { CreateTelesalesTaskActivityDto } from "../../application/dto/create-telesales-task-activity.dto";
import { TelesalesTaskActivityEntity } from "../../domain/entities/telesales-task-activity.entity";
import { CreateTelesalesTaskActivityUseCase } from "../../application/use-cases/create-telesales-task-activity.usecase";
import { UpdateTelesalesTaskActivityUseCase } from "../../application/use-cases/update-telesales-task-activity.usecase";
import { DeleteTelesalesTaskActivityUseCase } from "../../application/use-cases/delete-telesales-task-activity.usecase";
import { FindTelesalesTaskActivitiesUseCase } from "../../application/use-cases/find-telesales-task-activities.usecase";

@Controller("telesales-task-activity")
@UseGuards(JwtAuthGuard)
export class TelesalesTaskActivityController {
  constructor(
    private readonly createActivityUseCase: CreateTelesalesTaskActivityUseCase,
    private readonly updateActivityUseCase: UpdateTelesalesTaskActivityUseCase,
    private readonly deleteActivityUseCase: DeleteTelesalesTaskActivityUseCase,
    private readonly findAllActivitiesUseCase: FindTelesalesTaskActivitiesUseCase,
  ) {}

  /**
   * Lấy tất cả activities
   * GET /telesales-task-activity
   */
  @Get()
  async findAll(): Promise<TelesalesTaskActivityEntity[]> {
    return this.findAllActivitiesUseCase.execute();
  }

  /**
   * Tạo activity mới
   * POST /telesales-task-activity
   */
  @Post()
  async create(
    @Body() dto: CreateTelesalesTaskActivityDto,
  ): Promise<TelesalesTaskActivityEntity> {
    return this.createActivityUseCase.execute(dto);
  }

  /**
   * Bulk update activities - đặt trước route dynamic ":id" để tránh conflict
   * PUT /telesales-task-activity/bulk
   */
  @Put("bulk")
  async bulkUpdate(
    @Body() dto: BulkUpdateTelesalesTaskActivityDto,
  ): Promise<TelesalesTaskActivityEntity[]> {
    return this.updateActivityUseCase.execute(dto.activities);
  }

  /**
   * Xóa activity
   * DELETE /telesales-task-activity/:id
   */
  @Delete(":id")
  async delete(@Param("id") id: string): Promise<{ success: boolean }> {
    await this.deleteActivityUseCase.execute(id);
    return { success: true };
  }
}
