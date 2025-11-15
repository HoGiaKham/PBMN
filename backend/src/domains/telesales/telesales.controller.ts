import {
  Controller,
  Get,
  Query,
  Param,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { TelesalesService } from "./telesales.service";
import { SearchTelesalesTaskDto } from "./dto/search-telesales-task.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { TelesalesTaskEntity } from "./entities/telesales-task.entity";
import { TelesalesTaskActivityEntity } from "./entities/telesales-task-activity.entity";

@Controller("telesales")
@UseGuards(JwtAuthGuard)
export class TelesalesController {
  constructor(private readonly telesalesService: TelesalesService) {}

  /**
   * Search tasks với các filter
   * GET /telesales?phone=...&status=...&userId=...&adsUserId=...&page=...&limit=...
   */
  @Get()
  async searchTasks(
    @Query() dto: SearchTelesalesTaskDto,
  ): Promise<PaginatedResult<TelesalesTaskEntity>> {
    return this.telesalesService.searchTasks(dto);
  }

  /**
   * Lấy danh sách status có thể chuyển đến từ status hiện tại
   * GET /telesales/status/:statusId/available
   */
  @Get("status/:statusId/available")
  async getAvailableStatuses(
    @Param("statusId") statusId: string,
  ): Promise<TelesalesTaskActivityEntity[]> {
    return this.telesalesService.getAvailableStatuses(statusId);
  }

  /**
   * Xem chi tiết task
   * GET /telesales/:id
   */
  @Get(":id")
  async findTaskById(
    @Param("id") id: string,
  ): Promise<TelesalesTaskEntity> {
    return this.telesalesService.findTaskById(id);
  }
}

