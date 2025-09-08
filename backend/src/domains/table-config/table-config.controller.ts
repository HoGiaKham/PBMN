import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { GetActiveConfigQueryDto } from "./dto/get-active-config.dto";
import { SetActiveConfigDto } from "./dto/set-active-config.dto";
import { UpsertTableConfigDto } from "./dto/upsert-table-config.dto";
import { TableConfigSource } from "./enums";
import { TableConfigService } from "./table-config.service";
import { HttpResult } from "src/shared/dtos/http-result.dto";

@UseGuards(JwtAuthGuard)
@Controller("table-config")
export class TableConfigController {
  constructor(private readonly service: TableConfigService) {}

  /**
   * Lấy metadata nhóm cột (ColumnGroup) và tùy chọn kèm danh sách cột con.
   *
   * @route GET /table-config/metadata
   * @query withColumns - 'true' (mặc định) hoặc 'false' để quyết định có trả kèm columns không.
   * @returns Danh sách ColumnGroup (kèm columns nếu withColumns !== 'false').
   *
   * @note Chỉ đọc metadata, không phân quyền theo user.
   */
  @Get("metadata")
  getMetadata(
    @CurrentUserId("userId") userId: number,
    @Query("withColumns") withColumns?: string,
    @Query("enable") enable?: string,
    @Query("enableWorkflow") enableWorkflow?: string,
  ) {
    return this.service.getMetadata({
      withColumns: withColumns !== "false",
      enable: enable === undefined ? undefined : enable === "true",
      enableWorkflow:
        enableWorkflow === undefined ? undefined : enableWorkflow === "true",
    });
  }

  /**
   * Lấy danh sách tất cả cấu hình bảng (TableConfig) theo điều kiện lọc.
   *
   * @route GET /table-config/configs
   * @auth JWT bắt buộc (JwtAuthGuard).
   * @param userId - Id người dùng hiện tại (từ token).
   * @query ListTableConfigQueryDto - Có thể lọc theo ownerId, scope...
   * @returns Mảng TableConfig.
   *
   * @note Không ép buộc ownerId = userId, có thể lấy global hoặc config của người khác nếu query cho phép.
   */
  @Get("configs")
  getAllConfigs(
    @CurrentUserId("userId") userId: number,
    @Query("source") source: TableConfigSource,
  ) {
    return this.service.getAllConfigs(userId, source);
  }

  /**
   * Tạo mới một cấu hình bảng.
   *
   * @route POST /table-config/configs
   * @auth JWT bắt buộc.
   * @param userId - Id người dùng hiện tại.
   * @body UpsertTableConfigDto - Thông tin config (name, scope, columns...).
   * @returns TableConfig mới tạo.
   *
   * @throws BadRequestException - Nếu columns rỗng/invalid.
   */
  @Post("configs")
  createConfig(
    @CurrentUserId("userId") userId: number,
    @Body() dto: UpsertTableConfigDto,
  ) {
    return this.service.createConfig(userId, dto);
  }

  /**
   * Cập nhật một cấu hình bảng theo id.
   *
   * @route PUT /table-config/configs/:id
   * @auth JWT bắt buộc.
   * @param userId - Id người dùng hiện tại.
   * @param id - Id cấu hình cần cập nhật.
   * @body UpsertTableConfigDto - Thông tin config mới.
   * @returns TableConfig sau khi cập nhật.
   *
   * @throws NotFoundException - Nếu không tìm thấy config.
   */
  @Put("configs/:id")
  updateConfig(
    @CurrentUserId("userId") userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpsertTableConfigDto,
  ) {
    return this.service.updateConfig(userId, id, dto);
  }

  /**
   * Xoá một cấu hình bảng theo id.
   *
   * @route DELETE /table-config/configs/:id
   * @auth JWT bắt buộc.
   * @param id - Id cấu hình cần xoá.
   * @returns {sucess:true} nếu xoá thành công.
   *
   * @throws NotFoundException - Nếu config không tồn tại.
   */
  @Delete("configs/:id")
  deleteConfig(
    @CurrentUserId() userId: number,
    @Param("id", ParseIntPipe) id: number,
  ): Promise<HttpResult> {
    return this.service.deleteConfig(userId, id);
  }

  /**
   * Lấy danh sách cấu hình được phép sử dụng cho người dùng hiện tại.
   *
   * @route GET /table-config/configs/allowed
   * @auth JWT bắt buộc.
   * @param userId - Id người dùng hiện tại.
   * @query source - Chuỗi định danh nguồn (vd: 'campaigns', 'adsets', 'ads') để lọc theo bối cảnh.
   * @returns Danh sách TableConfig (GLOBAL hoặc ownerId = userId hoặc null).
   */
  @Get("configs/allowed")
  getAllowedConfigs(
    @CurrentUserId("userId") userId: number,
    @Query("source") source: string,
  ) {
    return this.service.getAllowedConfigs(userId, source);
  }

  /**
   * Lấy cấu hình đang active (đang được chọn) cho user & source hiện tại.
   *
   * @route GET /table-config/active
   * @auth JWT bắt buộc.
   * @param userId - Id người dùng hiện tại.
   * @query GetActiveConfigQueryDto - { source: string }
   * @returns TableConfig đang active hoặc fallback phù hợp, hoặc null nếu không có.
   */
  @Get("active")
  getActive(
    @CurrentUserId("userId") userId: number,
    @Query() q: GetActiveConfigQueryDto,
  ) {
    return this.service.getActiveConfig(userId, q);
  }

  /**
   * Thiết lập hoặc thay đổi cấu hình đang active cho user & source.
   *
   * @route PUT /table-config/active
   * @auth JWT bắt buộc.
   * @body SetActiveConfigDto - { userId, source, configId }
   * @returns Bản ghi TableConfigActive sau khi lưu.
   *
   * @throws NotFoundException  - Nếu configId không tồn tại.
   * @throws ForbiddenException - Nếu configId không thuộc danh sách allowed của user.
   */
  @Put("active")
  setActive(@CurrentUserId() userId: number, @Body() dto: SetActiveConfigDto) {
    return this.service.setActiveConfig(userId, dto);
  }
}
