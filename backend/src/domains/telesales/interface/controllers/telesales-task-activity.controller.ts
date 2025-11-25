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
import { CreateTelesalesTaskActivityDto } from "../../application/dto/create-telesales-task-activity.dto";
import { UpdateTelesalesTaskActivityDto } from "../../application/dto/update-telesales-task-activity.dto";
import { TelesalesTaskActivityEntity } from "../../domain/entities/telesales-task-activity.entity";
import { CreateTelesalesTaskActivityUseCase } from "../../application/use-cases/create-telesales-task-activity.usecase";
import { UpdateTelesalesTaskActivityUseCase } from "../../application/use-cases/update-telesales-task-activity.usecase";
import { DeleteTelesalesTaskActivityUseCase } from "../../application/use-cases/delete-telesales-task-activity.usecase";
import { FindTelesalesTaskActivitiesUseCase } from "../../application/use-cases/find-telesales-task-activities.usecase";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { GetTelesalesTaskActivityDto } from "../../application/dto/get-telesales-task-activity.dto";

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
   * Lấy danh sách activities (phân trang)
   * GET /telesales-task-activity
   */
  @Get()
  async findAll(
    @Query() query: GetTelesalesTaskActivityDto,
  ): Promise<PaginatedResult<TelesalesTaskActivityEntity>> {
    return this.findAllActivitiesUseCase.execute(query);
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
   * Cập nhật activity
   * PUT /telesales-task-activity/:id
   */
  @Put(":id")
  async update(
    @Param("id") id: string,
    @Body() dto: UpdateTelesalesTaskActivityDto,
  ): Promise<TelesalesTaskActivityEntity> {
    return this.updateActivityUseCase.execute(id, dto);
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
