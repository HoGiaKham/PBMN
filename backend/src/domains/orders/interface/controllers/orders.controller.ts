import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { Response } from "express";
import { CurrentUserId } from "src/common/decorators";
import { CurrentUserInfo } from "src/common/decorators/current-user-info.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { User } from "../../../users/domain/entities/user.entity";
import { CreateInternalNoteDto } from "../../application/dto/create-internal-note.dto";
import { CreateOrUpdateOrderDto } from "../../application/dto/create-or-update-order.dto";
import { GetOrderDashboardDto } from "../../application/dto/get-order-dashboard.dto";
import { GetOrderStatisticsDto } from "../../application/dto/get-order-statistics.dto";
import { GetOrderDto } from "../../application/dto/get-order.dto";
import { LookupOrdersDto } from "../../application/dto/lookup-orders.dto";
import { OrderDashboardResponse } from "../../application/dto/order-dashboard-response.dto";
import { OrderStatisticsResponse } from "../../application/dto/order-statistics-response.dto";
import { UpdateOrderPaymentDto } from "../../application/dto/update-order-payment.dto";
import { UpdateOrderItemDto } from "../../application/dto/update-order-item.dto";
import { UpdateOrderShippingDto } from "../../application/dto/update-order-shipping.dto";
import { UpdateOrderStatusDto } from "../../application/dto/update-order-status.dto";
import { CreateInternalNoteUseCase } from "../../application/use-cases/create-internal-note.usecase";
import { CreateOrUpdateOrderUseCase } from "../../application/use-cases/create-or-update-order.usecase";
import { DeleteOrderUseCase } from "../../application/use-cases/delete-order.usecase";
import { ExcelReportOrderUseCase } from "../../application/use-cases/excel-report-order.usecase";
import { FindOrderByIdUseCase } from "../../application/use-cases/find-order-by-id.usecase";
import { FindOrderHistoryUseCase } from "../../application/use-cases/find-order-history.usecase";
import { FindOrdersByConversationIdUseCase } from "../../application/use-cases/find-orders-by-conversation-id.usecase";
import { FindOrdersByCustomerIdUseCase } from "../../application/use-cases/find-orders-by-customer-id.usecase";
import { FindOrdersUseCase } from "../../application/use-cases/find-orders.usecase";
import { GetOrderDashboardUseCase } from "../../application/use-cases/get-order-dashboard.usecase";
import { GetOrderStatisticsUseCase } from "../../application/use-cases/get-order-statistics.usecase";
import { GetOrderProductStatisticsUseCase } from "../../application/use-cases/get-order-product-statistics.usecase";
import { LookupOrdersUseCase } from "../../application/use-cases/lookup-orders.usecase";
import { UpdateOrderPaymentUseCase } from "../../application/use-cases/update-order-payment.usecase";
import { UpdateOrderItemUseCase } from "../../application/use-cases/update-order-item.usecase";
import { UpdateOrderShippingUseCase } from "../../application/use-cases/update-order-shipping.usecase";
import { UpdateOrderStatusUseCase } from "../../application/use-cases/update-order-status.usecase";
import { ProcessOrderConversionUseCase } from "../../application/use-cases/process-order-conversion.usecase";
import { Timezone } from "src/common/decorators/timezone.decorator";

/**
 * Controller quản lý các API endpoint liên quan đến đơn hàng
 * Tất cả các endpoint đều yêu cầu xác thực JWT
 */
@Controller("orders")
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(
    private readonly findOrders: FindOrdersUseCase,
    private readonly findOrderById: FindOrderByIdUseCase,
    private readonly findOrdersByConversationId: FindOrdersByConversationIdUseCase,
    private readonly findOrdersByCustomerId: FindOrdersByCustomerIdUseCase,
    private readonly lookupOrders: LookupOrdersUseCase,
    private readonly updateOrderStatus: UpdateOrderStatusUseCase,
    private readonly deleteOrder: DeleteOrderUseCase,
    private readonly getOrderStatistics: GetOrderStatisticsUseCase,
    private readonly getOrderDashboard: GetOrderDashboardUseCase,
    private readonly createOrUpdateOrder: CreateOrUpdateOrderUseCase,
    private readonly findOrderHistory: FindOrderHistoryUseCase,
    private readonly createInternalNoteUseCase: CreateInternalNoteUseCase,
    private readonly updateOrderShipping: UpdateOrderShippingUseCase,
    private readonly updateOrderPayment: UpdateOrderPaymentUseCase,
    private readonly excelReportOrderUseCase: ExcelReportOrderUseCase,
    private readonly processOrderConversion: ProcessOrderConversionUseCase,
    private readonly getOrderProductStatistics: GetOrderProductStatisticsUseCase,
    private readonly updateOrderItemUseCase: UpdateOrderItemUseCase,
  ) { }
  /**
   * Tạo mới hoặc cập nhật đơn hàng
   * POST /orders
   * @param user - Thông tin người dùng hiện tại
   * @param dto - Dữ liệu đơn hàng cần tạo hoặc cập nhật
   * @returns Đơn hàng đã được tạo hoặc cập nhật
   */
  @Post()
  async createOrUpdate(
    @CurrentUserInfo() user: User,
    @Body() dto: CreateOrUpdateOrderDto,
  ) {
    return this.createOrUpdateOrder.execute(user, dto);
  }

  /**
   * Lấy danh sách đơn hàng với các bộ lọc và phân trang
   * GET /orders
   * @param userId - ID của người dùng hiện tại
   * @param payload - Các tham số truy vấn (filter, pagination, sort)
   * @returns Danh sách đơn hàng theo điều kiện tìm kiếm
   */
  @Get()
  async findAll(
    @CurrentUserId() userId: string,
    @Query() payload: GetOrderDto,
    @Timezone() timezone: string,
  ) {
    return this.findOrders.execute(payload, timezone);
  }

  /**
   * Lấy thống kê đơn hàng theo các tiêu chí
   * GET /orders/statistics
   * @param userId - ID của người dùng hiện tại
   * @param payload - Các tham số thống kê (khoảng thời gian, trạng thái, v.v.)
   * @returns Dữ liệu thống kê đơn hàng
   */
  @Get("statistics")
  async getStatistics(
    @CurrentUserId() userId: string,
    @Query() payload: GetOrderStatisticsDto,
  ): Promise<OrderStatisticsResponse> {
    return this.getOrderStatistics.execute(payload);
  }

  /**
   * endpoint thống kê sản phẩm theo bộ lọc đơn hàng
   * GET /orders/product-statistics
   */
  @Get("product-statistics")
  async getProductStatistics(
    @CurrentUserId() userId: string,
    @Query() payload: GetOrderDto,
    @Timezone() timezone: string,
  ) {
    return this.getOrderProductStatistics.execute(payload, timezone);
  }

  /**
   * Lấy dữ liệu dashboard đơn hàng
   * GET /orders/dashboard
   * @param userId - ID của người dùng hiện tại
   * @param payload - Các tham số dashboard (khoảng thời gian, filters, v.v.)
   * @returns Dữ liệu dashboard tổng quan về đơn hàng
   */
  @Get("dashboard")
  async getDashboard(
    @CurrentUserId() userId: string,
    @Query() payload: GetOrderDashboardDto,
  ): Promise<OrderDashboardResponse> {
    return this.getOrderDashboard.execute(payload);
  }

  /**
   * Tra cứu đơn hàng theo phone, psid, hoặc conversationId
   * GET /orders/lookup?phone=...&psid=...&conversationId=...
   * Phải đặt trước route :id để tránh conflict
   */
  @Get("lookup")
  async lookup(@Query() dto: LookupOrdersDto) {
    return this.lookupOrders.execute(dto);
  }

  /**
   * Tra cứu đơn hàng theo phone, psid, hoặc conversationId
   * GET /orders/lookup?phone=...&psid=...&conversationId=...
   * Phải đặt trước route :id để tránh conflict
   */
  @Post("excel-report-order")
  @UseInterceptors(FileInterceptor('file'))
  async excelReportOrder(
    @UploadedFile() file: Express.Multer.File,
    @Res() res: Response
  ) {

    const buffer = await this.excelReportOrderUseCase.execute(file.buffer);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="order-report.xlsx"',
    );
    res.setHeader('Content-Length', buffer.length);

    res.end(buffer);
  }

  /**
   * Lấy danh sách đơn hàng theo conversation ID
   * GET /orders/conversation/:conversationId
   * @param conversationId - ID của conversation
   * @returns Danh sách đơn hàng thuộc conversation
   */
  @Get("conversation/:conversationId")
  async findByConversationId(@Param("conversationId") conversationId: string) {
    return this.findOrdersByConversationId.execute(conversationId);
  }

  /**
   * Lấy danh sách đơn hàng theo customer ID
   * GET /orders/customer/:customerId
   * @param customerId - ID của khách hàng
   * @returns Danh sách đơn hàng của khách hàng
   */
  @Get("customer/:customerId")
  async findByCustomerId(@Param("customerId") customerId: string) {
    return this.findOrdersByCustomerId.execute(customerId);
  }

  /**
   * Lấy thông tin chi tiết đơn hàng theo ID
   * GET /orders/:id
   * @param id - ID của đơn hàng
   * @returns Thông tin chi tiết đơn hàng
   */
  @Get(":id")
  async findById(@Param("id") id: string) {
    return this.findOrderById.execute(id);
  }

  /**
   * Cập nhật trạng thái đơn hàng
   * PUT /orders/:id/status
   * @param id - ID của đơn hàng cần cập nhật
   * @param user - Thông tin người dùng thực hiện cập nhật
   * @param dto - Dữ liệu trạng thái mới
   * @returns Đơn hàng đã được cập nhật trạng thái
   */
  @Put(":id/status")
  async updateStatus(
    @Param("id") id: string,
    @CurrentUserInfo() user: User,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.updateOrderStatus.execute(id, user, dto);
  }

  /**
   * Cập nhật tổng tiền đơn hàng
   * PUT /orders/:id/status
   * @param id - ID của đơn hàng cần cập nhật
   * @param user - Thông tin người dùng thực hiện cập nhật
   * @param dto - Dữ liệu trạng thái mới
   * @returns Đơn hàng đã được cập nhật trạng thái
   */
  @Put(":id/payment")
  async updatePayment(
    @Param("id") id: string,
    @CurrentUserInfo() user: User,
    @Body() dto: UpdateOrderPaymentDto,
  ) {
    return this.updateOrderPayment.execute(id, user, dto);
  }

  /**
   * Lấy lịch sử đơn hàng và vận đơn
   * GET /orders/:id/history
   * @param id - ID của đơn hàng
   * @returns Lịch sử đơn hàng và vận đơn
   */
  @Get(":id/history")
  async getHistory(@Param("id") id: string) {
    return this.findOrderHistory.execute(id);
  }

  /**
   * Tạo ghi chú nội bộ cho đơn hàng
   * POST /orders/:id/internal-notes
   * @param id - ID của đơn hàng
   * @param userId - ID của người dùng hiện tại
   * @param dto - Dữ liệu ghi chú
   * @returns Đơn hàng đã được cập nhật với ghi chú mới
   */
  @Post(":id/internal-notes")
  async createInternalNote(
    @Param("id") id: string,
    @CurrentUserId() userId: string,
    @Body() dto: CreateInternalNoteDto,
  ) {
    return this.createInternalNoteUseCase.execute(id, userId, dto);
  }

  /**
   * Cập nhật thông tin vận chuyển cho đơn hàng
   * PUT /orders/:id/shipping
   * @param id - ID của đơn hàng cần cập nhật
   * @param user - Thông tin người dùng thực hiện cập nhật
   * @param dto - Dữ liệu vận chuyển mới (shipping provider, tracking number)
   * @returns Đơn hàng đã được cập nhật
   */
  @Put(":id/shipping")
  async updateShipping(
    @Param("id") id: string,
    @CurrentUserInfo() user: User,
    @Body() dto: UpdateOrderShippingDto,
  ) {
    return this.updateOrderShipping.execute(id, user, dto);
  }

  /**
   * Cập nhật order item (quantity, price, discount)
   * PUT /orders/items/:itemId
   * @param itemId - ID của order item cần cập nhật
   * @param user - Thông tin người dùng thực hiện cập nhật
   * @param dto - Dữ liệu order item mới
   * @returns Order item đã được cập nhật
   */
  @Put("items/:itemId")
  async updateOrderItem(
    @Param("itemId") itemId: string,
    @CurrentUserInfo() user: User,
    @Body() dto: UpdateOrderItemDto,
  ) {
    return this.updateOrderItemUseCase.execute(itemId, user, dto);
  }

  /**
   * Xử lý conversion order (gửi conversion event lên Facebook)
   * POST /orders/:id/process-conversion
   * @param id - ID của đơn hàng cần xử lý conversion
   * @returns Kết quả xử lý conversion
   */
  @Post(":id/process-conversion")
  async processConversion(@Param("id") id: string) {
    return this.processOrderConversion.execute(id);
  }

  /**
   * Xóa đơn hàng theo ID
   * DELETE /orders/:id
   * @param user - Thông tin người dùng thực hiện xóa
   * @param id - ID của đơn hàng cần xóa
   * @returns Kết quả xóa đơn hàng
   */
  @Delete(":id")
  async delete(@CurrentUserInfo() user: User, @Param("id") id: string) {
    await this.deleteOrder.execute(user, id);
    return { success: true };
  }
}
