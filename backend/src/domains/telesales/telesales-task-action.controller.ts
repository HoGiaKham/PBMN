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
import { TelesalesTaskActionService } from "./telesales-task-action.service";
import { CreateTelesalesTaskActionDto } from "./dto/create-telesales-task-action.dto";
import { UpdateTelesalesTaskActionDto } from "./dto/update-telesales-task-action.dto";
import { GetTelesalesTaskActionDto } from "./dto/get-telesales-task-action.dto";
import { TelesalesTaskActionEntity } from "./entities/telesales-task-action.entity";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

@Controller("telesales-task-action")
@UseGuards(JwtAuthGuard)
export class TelesalesTaskActionController {
  constructor(private readonly actionService: TelesalesTaskActionService) {}

  /**
   * Lấy danh sách actions với phân trang
   * GET /telesales-task-action?page=1&limit=20
   */
  @Get()
  async findAll(
    @Query() dto: GetTelesalesTaskActionDto,
  ): Promise<PaginatedResult<TelesalesTaskActionEntity>> {
    return this.actionService.findAll(dto);
  }

  /**
   * Tạo action mới
   * POST /telesales-task-action
   */
  @Post()
  async create(
    @Body() dto: CreateTelesalesTaskActionDto,
  ): Promise<TelesalesTaskActionEntity> {
    return this.actionService.create(dto);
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
    return this.actionService.update(id, dto);
  }

  /**
   * Xóa action
   * DELETE /telesales-task-action/:id
   */
  @Delete(":id")
  async delete(@Param("id") id: string): Promise<{ success: boolean }> {
    await this.actionService.delete(id);
    return { success: true };
  }
}

