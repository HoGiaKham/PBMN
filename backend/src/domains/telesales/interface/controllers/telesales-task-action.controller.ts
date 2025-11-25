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
import { CreateTelesalesTaskActionUseCase } from "../../application/use-cases/create-telesales-task-action.usecase";
import { UpdateTelesalesTaskActionUseCase } from "../../application/use-cases/update-telesales-task-action.usecase";
import { DeleteTelesalesTaskActionUseCase } from "../../application/use-cases/delete-telesales-task-action.usecase";
import { FindTelesalesTaskActionsUseCase } from "../../application/use-cases/find-telesales-task-actions.usecase";
import { CreateTelesalesTaskActionDto } from "../../application/dto/create-telesales-task-action.dto";
import { UpdateTelesalesTaskActionDto } from "../../application/dto/update-telesales-task-action.dto";
import { GetTelesalesTaskActionDto } from "../../application/dto/get-telesales-task-action.dto";
import { TelesalesTaskActionEntity } from "../../domain/entities/telesales-task-action.entity";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

@Controller("telesales-task-action")
@UseGuards(JwtAuthGuard)
export class TelesalesTaskActionController {
  constructor(
    private readonly createActionUseCase: CreateTelesalesTaskActionUseCase,
    private readonly updateActionUseCase: UpdateTelesalesTaskActionUseCase,
    private readonly deleteActionUseCase: DeleteTelesalesTaskActionUseCase,
    private readonly findAllActionsUseCase: FindTelesalesTaskActionsUseCase,
  ) {}

  /**
   * Lấy danh sách actions với phân trang
   * GET /telesales-task-action?page=1&limit=20
   */
  @Get()
  async findAll(
    @Query() dto: GetTelesalesTaskActionDto,
  ): Promise<PaginatedResult<TelesalesTaskActionEntity>> {
    return this.findAllActionsUseCase.execute(dto);
  }

  /**
   * Tạo action mới
   * POST /telesales-task-action
   */
  @Post()
  async create(
    @Body() dto: CreateTelesalesTaskActionDto,
  ): Promise<TelesalesTaskActionEntity> {
    return this.createActionUseCase.execute(dto);
  }

  /**
   * Cập nhật action
   * PUT /telesales-task-action/:id
   */
  @Put(":id")
  async update(
    @Param("id") id: string,
    @Body() dto: UpdateTelesalesTaskActionDto,
  ): Promise<TelesalesTaskActionEntity> {
    return this.updateActionUseCase.execute(id, dto);
  }

  /**
   * Xóa action
   * DELETE /telesales-task-action/:id
   */
  @Delete(":id")
  async delete(@Param("id") id: string): Promise<{ success: boolean }> {
    await this.deleteActionUseCase.execute(id);
    return { success: true };
  }
}

