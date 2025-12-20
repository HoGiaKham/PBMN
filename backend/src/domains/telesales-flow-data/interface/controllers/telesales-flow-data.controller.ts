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
import { CreateTelesalesFlowDataDto } from "../../application/dto/create-telesales-flow-data.dto";
import { UpdateTelesalesFlowDataDto } from "../../application/dto/update-telesales-flow-data.dto";
import { GetTelesalesFlowDataDto } from "../../application/dto/get-telesales-flow-data.dto";
import { UpdateApproveStatusTelesalesFlowDataDto } from "../../application/dto/update-approve-status-telesales-flow-data.dto";
import { FindTelesalesFlowDataUseCase } from "../../application/use-cases/find-telesales-flow-data.usecase";
import { FindTelesalesFlowDataByIdUseCase } from "../../application/use-cases/find-telesales-flow-data-by-id.usecase";
import { CreateTelesalesFlowDataUseCase } from "../../application/use-cases/create-telesales-flow-data.usecase";
import { UpdateTelesalesFlowDataUseCase } from "../../application/use-cases/update-telesales-flow-data.usecase";
import { DeleteTelesalesFlowDataUseCase } from "../../application/use-cases/delete-telesales-flow-data.usecase";
import { UpdateApproveStatusTelesalesFlowDataUseCase } from "../../application/use-cases/update-approve-status-telesales-flow-data.usecase";
import { FindAllTelesalesFlowDataUseCase } from "../../application/use-cases/find-all-telesales-flow-data.usecase";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";

/**
 * Controller quản lý TelesalesFlowData
 * Cung cấp các API CRUD cho TelesalesFlowData
 */
@Controller("telesales-flow-data")
@UseGuards(JwtAuthGuard)
export class TelesalesFlowDataController {
  constructor(
    private readonly findTelesalesFlowDataUseCase: FindTelesalesFlowDataUseCase,
    private readonly findAllTelesalesFlowDataUseCase: FindAllTelesalesFlowDataUseCase,
    private readonly findTelesalesFlowDataByIdUseCase: FindTelesalesFlowDataByIdUseCase,
    private readonly createTelesalesFlowDataUseCase: CreateTelesalesFlowDataUseCase,
    private readonly updateTelesalesFlowDataUseCase: UpdateTelesalesFlowDataUseCase,
    private readonly deleteTelesalesFlowDataUseCase: DeleteTelesalesFlowDataUseCase,
    private readonly updateApproveStatusTelesalesFlowDataUseCase: UpdateApproveStatusTelesalesFlowDataUseCase,
  ) {}

  /**
   * Lấy danh sách TelesalesFlowData của user hiện tại với phân trang và filter
   *
   * @route GET /telesales-flow-data
   * @query GetTelesalesFlowDataDto - Các tham số filter và phân trang
   * @returns Danh sách TelesalesFlowData của user hiện tại với phân trang
   */
  @Get()
  async findAll(@Query() dto: GetTelesalesFlowDataDto, @CurrentUserId() userId: string) {
    return this.findTelesalesFlowDataUseCase.execute(dto, userId);
  }

  /**
   * Lấy tất cả TelesalesFlowData (không filter theo userId) với phân trang và filter
   * Dùng cho admin hoặc khi cần xem tất cả
   *
   * @route GET /telesales-flow-data/all
   * @query GetTelesalesFlowDataDto - Các tham số filter và phân trang
   * @returns Danh sách tất cả TelesalesFlowData với phân trang
   */
  @Get("all")
  async findAllData(@Query() dto: GetTelesalesFlowDataDto) {
    return this.findAllTelesalesFlowDataUseCase.execute(dto);
  }

  /**
   * Lấy thông tin chi tiết TelesalesFlowData theo ID
   *
   * @route GET /telesales-flow-data/:id
   * @param id - ID của TelesalesFlowData (UUID)
   * @returns TelesalesFlowData với đầy đủ thông tin
   */
  @Get(":id")
  async findById(@Param("id") id: string) {
    return this.findTelesalesFlowDataByIdUseCase.execute(id);
  }

  /**
   * Tạo TelesalesFlowData mới
   *
   * @route POST /telesales-flow-data
   * @body CreateTelesalesFlowDataDto - Thông tin TelesalesFlowData cần tạo
   * @returns TelesalesFlowData vừa được tạo
   */
  @Post()
  async create(
    @Body() dto: CreateTelesalesFlowDataDto,
    @CurrentUserId() userId: string,
  ) {
    return this.createTelesalesFlowDataUseCase.execute(dto, userId);
  }

  /**
   * Cập nhật thông tin TelesalesFlowData
   *
   * @route PUT /telesales-flow-data/:id
   * @param id - ID của TelesalesFlowData cần cập nhật
   * @body UpdateTelesalesFlowDataDto - Thông tin TelesalesFlowData cần cập nhật
   * @returns TelesalesFlowData đã được cập nhật
   */
  @Put(":id")
  async update(
    @Param("id") id: string,
    @Body() dto: UpdateTelesalesFlowDataDto,
    @CurrentUserId() userId: string,
  ) {
    return this.updateTelesalesFlowDataUseCase.execute(id, dto, userId);
  }

  /**
   * Xóa TelesalesFlowData
   *
   * @route DELETE /telesales-flow-data/:id
   * @param id - ID của TelesalesFlowData cần xóa
   * @returns Kết quả xóa (success: boolean)
   */
  @Delete(":id")
  async delete(@Param("id") id: string, @CurrentUserId() userId: string) {
    await this.deleteTelesalesFlowDataUseCase.execute(id, userId);
    return { success: true };
  }

  /**
   * Cập nhật trạng thái phê duyệt TelesalesFlowData
   * Hỗ trợ: APPROVED, REJECTED, WAITING_APPROVAL
   *
   * @route PUT /telesales-flow-data/:id/approve-status
   * @param id - ID của TelesalesFlowData cần cập nhật
   * @body UpdateApproveStatusTelesalesFlowDataDto - Trạng thái phê duyệt mới
   * @returns TelesalesFlowData đã được cập nhật
   */
  @Put(":id/approve-status")
  async updateApproveStatus(
    @Param("id") id: string,
    @Body() dto: UpdateApproveStatusTelesalesFlowDataDto,
    @CurrentUserId() userId: string,
  ) {
    return this.updateApproveStatusTelesalesFlowDataUseCase.execute(id, dto, userId);
  }
}


