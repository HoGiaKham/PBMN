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
import { CreateLadiPageDto } from "../../application/dto/create-ladi-page.dto";
import { UpdateLadiPageDto } from "../../application/dto/update-ladi-page.dto";
import { GetLadiPageDto } from "../../application/dto/get-ladi-page.dto";
import { ApproveLadiPageDto } from "../../application/dto/approve-ladi-page.dto";
import { FindLadiPagesUseCase } from "../../application/use-cases/find-ladi-pages.usecase";
import { FindLadiPageByIdUseCase } from "../../application/use-cases/find-ladi-page-by-id.usecase";
import { CreateLadiPageUseCase } from "../../application/use-cases/create-ladi-page.usecase";
import { UpdateLadiPageUseCase } from "../../application/use-cases/update-ladi-page.usecase";
import { DeleteLadiPageUseCase } from "../../application/use-cases/delete-ladi-page.usecase";
import { ApproveLadiPageUseCase } from "../../application/use-cases/approve-ladi-page.usecase";
import { RequestApprovalLadiPageUseCase } from "../../application/use-cases/request-approval-ladi-page.usecase";
import { FindAllLadiPagesUseCase } from "../../application/use-cases/find-all-ladi-pages.usecase";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";

/**
 * Controller quản lý LadiPages
 * Cung cấp các API CRUD cho LadiPage
 */
@Controller("ladi-pages")
@UseGuards(JwtAuthGuard)
export class LadiPageController {
  constructor(
    private readonly findLadiPagesUseCase: FindLadiPagesUseCase,
    private readonly findAllLadiPagesUseCase: FindAllLadiPagesUseCase,
    private readonly findLadiPageByIdUseCase: FindLadiPageByIdUseCase,
    private readonly createLadiPageUseCase: CreateLadiPageUseCase,
    private readonly updateLadiPageUseCase: UpdateLadiPageUseCase,
    private readonly deleteLadiPageUseCase: DeleteLadiPageUseCase,
    private readonly approveLadiPageUseCase: ApproveLadiPageUseCase,
    private readonly requestApprovalLadiPageUseCase: RequestApprovalLadiPageUseCase,
  ) {}

  /**
   * Lấy danh sách LadiPages của user hiện tại với phân trang và filter
   *
   * @route GET /ladi-pages
   * @query GetLadiPageDto - Các tham số filter và phân trang
   * @query search - Từ khóa tìm kiếm (link, name, description)
   * @query isActive - Lọc theo trạng thái hoạt động
   * @query page - Số trang (mặc định: 1)
   * @query limit - Số lượng items mỗi trang (mặc định: 20)
   * @returns Danh sách LadiPages của user hiện tại với phân trang
   *
   * @example
   * GET /ladi-pages?isActive=true&page=1&limit=20
   * GET /ladi-pages?search=example.com
   */
  @Get()
  async findAll(
    @Query() dto: GetLadiPageDto,
    @CurrentUserId() userId: string,
  ) {
    return this.findLadiPagesUseCase.execute(dto, userId);
  }

  /**
   * Lấy tất cả LadiPages (không filter theo userId) với phân trang và filter
   * Dùng cho admin hoặc khi cần xem tất cả
   *
   * @route GET /ladi-pages/all
   * @query GetLadiPageDto - Các tham số filter và phân trang
   * @query search - Từ khóa tìm kiếm (link, name, description)
   * @query isActive - Lọc theo trạng thái hoạt động
   * @query page - Số trang (mặc định: 1)
   * @query limit - Số lượng items mỗi trang (mặc định: 20)
   * @returns Danh sách tất cả LadiPages với phân trang
   *
   * @example
   * GET /ladi-pages/all?isActive=true&page=1&limit=20
   * GET /ladi-pages/all?search=example.com
   */
  @Get("all")
  async findAllPages(@Query() dto: GetLadiPageDto) {
    return this.findAllLadiPagesUseCase.execute(dto);
  }

  /**
   * Lấy thông tin chi tiết LadiPage theo ID
   *
   * @route GET /ladi-pages/:id
   * @param id - ID của LadiPage (UUID)
   * @returns LadiPage với đầy đủ thông tin
   *
   * @example
   * GET /ladi-pages/uuid-123
   */
  @Get(":id")
  async findById(@Param("id") id: string) {
    return this.findLadiPageByIdUseCase.execute(id);
  }

  /**
   * Tạo LadiPage mới
   *
   * @route POST /ladi-pages
   * @body CreateLadiPageDto - Thông tin LadiPage cần tạo
   * @returns LadiPage vừa được tạo
   *
   * @example
   * POST /ladi-pages
   * Body: {
   *   "link": "https://example.ladipage.vn",
   *   "name": "Trang chủ",
   *   "description": "Trang landing page chính",
   *   "isActive": true
   * }
   */
  @Post()
  async create(
    @Body() dto: CreateLadiPageDto,
    @CurrentUserId() userId: string,
  ) {
    return this.createLadiPageUseCase.execute(dto, userId);
  }

  /**
   * Cập nhật thông tin LadiPage
   *
   * @route PUT /ladi-pages/:id
   * @param id - ID của LadiPage cần cập nhật
   * @body UpdateLadiPageDto - Thông tin LadiPage cần cập nhật
   * @returns LadiPage đã được cập nhật
   *
   * @example
   * PUT /ladi-pages/uuid-123
   * Body: {
   *   "name": "Trang mới",
   *   "isActive": false
   * }
   */
  @Put(":id")
  async update(
    @Param("id") id: string,
    @Body() dto: UpdateLadiPageDto,
    @CurrentUserId() userId: string,
  ) {
    return this.updateLadiPageUseCase.execute(id, dto, userId);
  }

  /**
   * Xóa LadiPage
   *
   * @route DELETE /ladi-pages/:id
   * @param id - ID của LadiPage cần xóa
   * @returns Kết quả xóa (success: boolean)
   *
   * @example
   * DELETE /ladi-pages/uuid-123
   */
  @Delete(":id")
  async delete(
    @Param("id") id: string,
    @CurrentUserId() userId: string,
  ) {
    await this.deleteLadiPageUseCase.execute(id, userId);
    return { success: true };
  }

  /**
   * Gửi yêu cầu duyệt LadiPage (cập nhật needApprove = true)
   *
   * @route POST /ladi-pages/:id/request-approval
   * @param id - ID của LadiPage cần gửi yêu cầu duyệt
   * @returns LadiPage đã được cập nhật needApprove = true
   *
   * @example
   * POST /ladi-pages/uuid-123/request-approval
   */
  @Post(":id/request-approval")
  async requestApproval(
    @Param("id") id: string,
    @CurrentUserId() userId: string,
  ) {
    return this.requestApprovalLadiPageUseCase.execute(id, userId);
  }

  /**
   * Phê duyệt LadiPage (chuyển approved sang true)
   *
   * @route POST /ladi-pages/:id/approve
   * @param id - ID của LadiPage cần phê duyệt
   * @body ApproveLadiPageDto - Thông tin phê duyệt (flowId)
   * @returns LadiPage đã được phê duyệt
   *
   * @example
   * POST /ladi-pages/uuid-123/approve
   * Body: { "flowId": "uuid-flow-123" }
   */
  @Post(":id/approve")
  async approve(
    @Param("id") id: string,
    @Body() dto: ApproveLadiPageDto,
    @CurrentUserId() userId: string,
  ) {
    return this.approveLadiPageUseCase.execute(id, dto, userId);
  }
}

