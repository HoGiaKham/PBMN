import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards
} from "@nestjs/common";
import { CurrentUserInfo } from "src/common/decorators";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CreateManualVatInvoiceDto } from "../../application/dto/create-manual-vat-invoice.dto";
import { CreateManualVatInvoiceUseCase } from "../../application/use-cases/vat-invoices/create-manual-vat-invoice.usecase";
import { GetInvoiceHistoryByOrderIdUseCase } from "../../application/use-cases/vat-invoices/get-invoice-history-by-order-id.usecase";
import { User } from "src/domains/users/domain/entities/user.entity";

/**
 * Controller quản lý BlacklistPhone
 * Cung cấp các API CRUD cho số điện thoại blacklist
 */
@Controller("accounting")
@UseGuards(JwtAuthGuard)
export class AccountingController {
  constructor(
    private readonly createManualVatInvoiceUseCase: CreateManualVatInvoiceUseCase,
    private readonly getInvoiceHistoryByOrderIdUseCase: GetInvoiceHistoryByOrderIdUseCase,
  ) { }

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
  @Post('/vat-invoices')
  async createManualVatInvoices(
    @Body() dto: CreateManualVatInvoiceDto,
    @CurrentUserInfo() user: User,
  ) {
    return this.createManualVatInvoiceUseCase.execute(dto, user);
  }

  /**
   * Lấy lịch sử xuất hóa đơn VAT theo order ID
   * GET /accounting/orders/:orderId/invoice-history
   * @param orderId - ID của đơn hàng
   * @returns Lịch sử xuất hóa đơn VAT
   */
  @Get('/orders/:orderId/invoice-history')
  async getInvoiceHistory(@Param('orderId') orderId: string) {
    return this.getInvoiceHistoryByOrderIdUseCase.execute(orderId);
  }
}
