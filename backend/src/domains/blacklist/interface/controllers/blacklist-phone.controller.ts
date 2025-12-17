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
import { CreateBlacklistPhoneDto } from "../../application/dto/create-blacklist-phone.dto";
import { UpdateBlacklistPhoneDto } from "../../application/dto/update-blacklist-phone.dto";
import { GetBlacklistPhoneDto } from "../../application/dto/get-blacklist-phone.dto";
import { FindBlacklistPhonesUseCase } from "../../application/use-cases/find-blacklist-phones.usecase";
import { CreateBlacklistPhoneUseCase } from "../../application/use-cases/create-blacklist-phone.usecase";
import { UpdateBlacklistPhoneUseCase } from "../../application/use-cases/update-blacklist-phone.usecase";
import { DeleteBlacklistPhoneUseCase } from "../../application/use-cases/delete-blacklist-phone.usecase";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";

/**
 * Controller quản lý BlacklistPhone
 * Cung cấp các API CRUD cho số điện thoại blacklist
 */
@Controller("blacklist-phones")
@UseGuards(JwtAuthGuard)
export class BlacklistPhoneController {
  constructor(
    private readonly findBlacklistPhonesUseCase: FindBlacklistPhonesUseCase,
    private readonly createBlacklistPhoneUseCase: CreateBlacklistPhoneUseCase,
    private readonly updateBlacklistPhoneUseCase: UpdateBlacklistPhoneUseCase,
    private readonly deleteBlacklistPhoneUseCase: DeleteBlacklistPhoneUseCase,
  ) {}

  /**
   * Lấy danh sách BlacklistPhones với phân trang và filter
   *
   * @route GET /blacklist-phones
   * @query GetBlacklistPhoneDto - Các tham số filter và phân trang
   * @query search - Từ khóa tìm kiếm (số điện thoại)
   * @query page - Số trang (mặc định: 1)
   * @query limit - Số lượng items mỗi trang (mặc định: 20)
   * @returns Danh sách BlacklistPhones với phân trang
   *
   * @example
   * GET /blacklist-phones?search=0901234567&page=1&limit=20
   */
  @Get()
  async findAll(@Query() dto: GetBlacklistPhoneDto) {
    return this.findBlacklistPhonesUseCase.execute(dto);
  }

  /**
   * Tạo BlacklistPhone mới
   *
   * @route POST /blacklist-phones
   * @body CreateBlacklistPhoneDto - Thông tin số điện thoại cần blacklist
   * @returns BlacklistPhone vừa được tạo
   *
   * @example
   * POST /blacklist-phones
   * Body: {
   *   "phone": "0901234567",
   *   "createdBy": "uuid-user-id"
   * }
   */
  @Post()
  async create(@Body() dto: CreateBlacklistPhoneDto) {
    return this.createBlacklistPhoneUseCase.execute(dto);
  }

  /**
   * Cập nhật thông tin BlacklistPhone
   *
   * @route PUT /blacklist-phones/:id
   * @param id - ID của BlacklistPhone cần cập nhật
   * @body UpdateBlacklistPhoneDto - Thông tin cần cập nhật
   * @returns BlacklistPhone đã được cập nhật
   *
   * @example
   * PUT /blacklist-phones/uuid-123
   * Body: {
   *   "phone": "0901234568",
   *   "updatedBy": "uuid-user-id"
   * }
   */
  @Put(":id")
  async update(@Param("id") id: string, @Body() dto: UpdateBlacklistPhoneDto) {
    return this.updateBlacklistPhoneUseCase.execute(id, dto);
  }

  /**
   * Xóa BlacklistPhone
   *
   * @route DELETE /blacklist-phones/:id
   * @param id - ID của BlacklistPhone cần xóa
   * @returns Kết quả xóa (success: boolean)
   *
   * @example
   * DELETE /blacklist-phones/uuid-123
   */
  @Delete(":id")
  async delete(@Param("id") id: string) {
    await this.deleteBlacklistPhoneUseCase.execute(id);
    return { success: true };
  }
}

