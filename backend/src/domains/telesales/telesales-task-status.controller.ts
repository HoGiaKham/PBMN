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
import { TelesalesTaskStatusService } from "./telesales-task-status.service";
import { CreateTelesalesTaskStatusDto } from "./dto/create-telesales-task-status.dto";
import { UpdateTelesalesTaskStatusDto } from "./dto/update-telesales-task-status.dto";
import { GetTelesalesTaskStatusDto } from "./dto/get-telesales-task-status.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { TelesalesTaskStatusEntity } from "./entities/telesales-task-status.entity";

@Controller("telesales-task-status")
@UseGuards(JwtAuthGuard)
export class TelesalesTaskStatusController {
  constructor(
    private readonly statusService: TelesalesTaskStatusService,
  ) {}

  /**
   * Lấy danh sách status với phân trang và filter
   * GET /telesales-task-status?isActive=true&page=1&limit=20
   */
  @Get()
  async findAll(
    @Query() dto: GetTelesalesTaskStatusDto,
  ): Promise<PaginatedResult<TelesalesTaskStatusEntity>> {
    return this.statusService.findAll(dto);
  }

  /**
   * Lấy tất cả status (không phân trang) - dùng cho dropdown
   * GET /telesales-task-status/all?isActive=true
   */
  @Get("all")
  async findAllAll(
    @Query("isActive") isActive?: boolean,
  ): Promise<TelesalesTaskStatusEntity[]> {
    return this.statusService.findAllAll(
      isActive !== undefined ? isActive === true : undefined,
    );
  }

  /**
   * Lấy status theo ID
   * GET /telesales-task-status/:id
   */
  @Get(":id")
  async findById(
    @Param("id") id: string,
  ): Promise<TelesalesTaskStatusEntity> {
    return this.statusService.findById(id);
  }

  /**
   * Lấy status theo code
   * GET /telesales-task-status/code/:code
   */
  @Get("code/:code")
  async findByCode(
    @Param("code") code: string,
  ): Promise<TelesalesTaskStatusEntity> {
    return this.statusService.findByCode(code);
  }

  /**
   * Tạo status mới
   * POST /telesales-task-status
   */
  @Post()
  async create(
    @Body() dto: CreateTelesalesTaskStatusDto,
  ): Promise<TelesalesTaskStatusEntity> {
    return this.statusService.create(dto);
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
    return this.statusService.update(id, dto);
  }

  /**
   * Xóa status
   * DELETE /telesales-task-status/:id
   */
  @Delete(":id")
  async delete(@Param("id") id: string): Promise<{ success: boolean }> {
    await this.statusService.delete(id);
    return { success: true };
  }
}

