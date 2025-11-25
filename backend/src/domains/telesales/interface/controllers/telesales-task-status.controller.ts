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
import { CreateTelesalesTaskStatusUseCase } from "../../application/use-cases/create-telesales-task-status.usecase";
import { UpdateTelesalesTaskStatusConfigUseCase } from "../../application/use-cases/update-telesales-task-status-config.usecase";
import { DeleteTelesalesTaskStatusUseCase } from "../../application/use-cases/delete-telesales-task-status.usecase";
import { FindTelesalesTaskStatusesUseCase } from "../../application/use-cases/find-telesales-task-statuses.usecase";
import { FindTelesalesTaskStatusesWithoutPaginationUseCase } from "../../application/use-cases/find-telesales-task-statuses-without-pagination.usecase";
import { FindTelesalesTaskStatusByIdUseCase } from "../../application/use-cases/find-telesales-task-status-by-id.usecase";
import { FindTelesalesTaskStatusByCodeUseCase } from "../../application/use-cases/find-telesales-task-status-by-code.usecase";
import { CreateTelesalesTaskStatusDto } from "../../application/dto/create-telesales-task-status.dto";
import { UpdateTelesalesTaskStatusDto } from "../../application/dto/update-telesales-task-status.dto";
import { GetTelesalesTaskStatusDto } from "../../application/dto/get-telesales-task-status.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { TelesalesTaskStatusEntity } from "../../domain/entities/telesales-task-status.entity";

@Controller("telesales-task-status")
@UseGuards(JwtAuthGuard)
export class TelesalesTaskStatusController {
  constructor(
    private readonly createStatusUseCase: CreateTelesalesTaskStatusUseCase,
    private readonly updateStatusConfigUseCase: UpdateTelesalesTaskStatusConfigUseCase,
    private readonly deleteStatusUseCase: DeleteTelesalesTaskStatusUseCase,
    private readonly findAllStatusesUseCase: FindTelesalesTaskStatusesUseCase,
    private readonly findAllStatusesWithoutPaginationUseCase: FindTelesalesTaskStatusesWithoutPaginationUseCase,
    private readonly findStatusByIdUseCase: FindTelesalesTaskStatusByIdUseCase,
    private readonly findStatusByCodeUseCase: FindTelesalesTaskStatusByCodeUseCase,
  ) {}

  /**
   * Lấy danh sách status với phân trang và filter
   * GET /telesales-task-status?isActive=true&page=1&limit=20
   */
  @Get()
  async findAll(
    @Query() dto: GetTelesalesTaskStatusDto,
  ): Promise<PaginatedResult<TelesalesTaskStatusEntity>> {
    return this.findAllStatusesUseCase.execute(dto);
  }

  /**
   * Lấy tất cả status (không phân trang) - dùng cho dropdown
   * GET /telesales-task-status/all?isActive=true
   */
  @Get("all")
  async findAllAll(
    @Query("isActive") isActive?: boolean,
  ): Promise<TelesalesTaskStatusEntity[]> {
    return this.findAllStatusesWithoutPaginationUseCase.execute(
      isActive !== undefined ? isActive === true : undefined,
    );
  }

  /**
   * Lấy status theo ID
   * GET /telesales-task-status/:id
   */
  @Get(":id")
  async findById(@Param("id") id: string): Promise<TelesalesTaskStatusEntity> {
    return this.findStatusByIdUseCase.execute(id);
  }

  /**
   * Lấy status theo code
   * GET /telesales-task-status/code/:code
   */
  @Get("code/:code")
  async findByCode(
    @Param("code") code: string,
  ): Promise<TelesalesTaskStatusEntity> {
    return this.findStatusByCodeUseCase.execute(code);
  }

  /**
   * Tạo status mới
   * POST /telesales-task-status
   */
  @Post()
  async create(
    @Body() dto: CreateTelesalesTaskStatusDto,
  ): Promise<TelesalesTaskStatusEntity> {
    return this.createStatusUseCase.execute(dto);
  }

  /**
   * Cập nhật status
   * PUT /telesales-task-status/:id
   */
  @Put(":id")
  async update(
    @Param("id") id: string,
    @Body() dto: UpdateTelesalesTaskStatusDto,
  ): Promise<TelesalesTaskStatusEntity> {
    return this.updateStatusConfigUseCase.execute(id, dto);
  }

  /**
   * Xóa status
   * DELETE /telesales-task-status/:id
   */
  @Delete(":id")
  async delete(@Param("id") id: string): Promise<{ success: boolean }> {
    await this.deleteStatusUseCase.execute(id);
    return { success: true };
  }
}
