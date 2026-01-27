import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { CurrentUserInfo } from "src/common/decorators";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { User } from "src/domains/users/domain/entities/user.entity";
import { CalculateMultipleShippingFeeDto } from "../../application/dto/calculate-multiple-shipping-fee.dto";
import { CalculateShippingFeeDto } from "../../application/dto/calculate-shipping-fee.dto";
import { CancelShipmentDto } from "../../application/dto/cancel-shipment.dto";
import { CreateOrUpdateShipmentDto } from "../../application/dto/create-or-update-shipment.dto";
import { PrintShipmentLabelDto } from "../../application/dto/print-shipment-label.dto";
import { UpdateShipmentStatusDto } from "../../application/dto/update-shipment-status.dto";
import { CalculateMultipleShippingFeeUseCase } from "../../application/use-cases/calculate-multiple-shipping-fee.usecase";
import { CalculateShippingFeeUseCase } from "../../application/use-cases/calculate-shipping-fee.usecase";
import { CancelShipmentUseCase } from "../../application/use-cases/cancel-shipment.usecase";
import { CreateOrUpdateShipmentUseCase } from "../../application/use-cases/create-or-update-shipment.usecase";
import { FindShipmentByIdUseCase } from "../../application/use-cases/find-shipment-by-id.usecase";
import { FindShipmentsByOrderIdUseCase } from "../../application/use-cases/find-shipments-by-order-id.usecase";
import { PrintShipmentLabelUseCase } from "../../application/use-cases/print-shipment-label.usecase";
import { SendShipmentToProviderUseCase } from "../../application/use-cases/send-shipment-to-provider.usecase";
import { UpdateShipmentStatusUseCase } from "../../application/use-cases/update-shipment-status.usecase";

/**
 * Controller quản lý các API endpoint liên quan đến vận đơn (shipments) của đơn hàng
 * Tất cả các endpoint đều yêu cầu xác thực JWT
 */
@Controller("orders/shipments")
@UseGuards(JwtAuthGuard)
export class OrderShipmentsController {
  constructor(
    private readonly calculateShippingFee: CalculateShippingFeeUseCase,
    private readonly calculateMultipleShippingFee: CalculateMultipleShippingFeeUseCase,
    private readonly cancelShipment: CancelShipmentUseCase,
    private readonly createOrUpdateShipment: CreateOrUpdateShipmentUseCase,
    private readonly sendShipmentToProvider: SendShipmentToProviderUseCase,
    private readonly findShipmentById: FindShipmentByIdUseCase,
    private readonly findShipmentsByOrderId: FindShipmentsByOrderIdUseCase,
    private readonly printShipmentLabel: PrintShipmentLabelUseCase,
    private readonly updateShipmentStatus: UpdateShipmentStatusUseCase,
  ) { }

  /**
   * Tạo mới hoặc cập nhật vận đơn (chỉ lưu, không gửi provider)
   * POST /orders/shipments
   * @param userId - ID của người dùng hiện tại
   * @param dto - Dữ liệu vận đơn cần tạo hoặc cập nhật
   * @returns Vận đơn đã được tạo hoặc cập nhật
   */
  @Post()
  async createOrUpdate(
    @CurrentUserInfo() user: User,
    @Body() dto: CreateOrUpdateShipmentDto,
  ) {
    return this.createOrUpdateShipment.execute(user, dto);
  }

  /**
   * Gửi vận đơn sang provider (chỉ cần orderId)
   * POST /orders/shipments/send
   * @param userId - ID của người dùng hiện tại
   * @param body - Chỉ cần orderId
   * @returns Vận đơn đã được gửi sang provider
   */
  @Post("send")
  async sendToProvider(
    @CurrentUserInfo() user: User,
    @Body() body: { orderId: string },
  ) {
    return this.sendShipmentToProvider.execute(user, body.orderId);
  }

  /**
   * Lấy danh sách vận đơn theo order ID
   * GET /orders/shipments/order/:orderId
   * Phải đặt trước route :id để tránh conflict
   * @param orderId - ID của đơn hàng
   * @returns Danh sách vận đơn thuộc đơn hàng
   */
  @Get("order/:orderId")
  async findAll(@Param("orderId") orderId: string) {
    return this.findShipmentsByOrderId.execute(orderId);
  }

  /**
   * Lấy thông tin chi tiết vận đơn theo ID
   * GET /orders/shipments/:id
   * @param id - ID của vận đơn
   * @returns Thông tin chi tiết vận đơn
   */
  @Get(":id")
  async findById(@Param("id") id: string) {
    return this.findShipmentById.execute(id);
  }

  /**
   * Tính phí vận chuyển cho một đơn hàng
   * POST /orders/shipments/calculate-fee
   * @param dto - Dữ liệu tính phí vận chuyển (địa chỉ, trọng lượng, kích thước, v.v.)
   * @returns Thông tin phí vận chuyển
   */
  @Post("calculate-fee")
  async calculateFee(@Body() dto: CalculateShippingFeeDto) {
    return this.calculateShippingFee.execute(dto);
  }

  /**
   * Tính phí vận chuyển cho nhiều đơn hàng cùng lúc
   * POST /orders/shipments/calculate-multiple-fee
   * @param dto - Dữ liệu tính phí vận chuyển cho nhiều đơn hàng
   * @returns Danh sách thông tin phí vận chuyển cho từng đơn hàng
   */
  @Post("calculate-multiple-fee")
  async calculateMultipleFee(@Body() dto: CalculateMultipleShippingFeeDto) {
    return this.calculateMultipleShippingFee.execute(dto);
  }

  /**
   * Hủy vận đơn
   * POST /orders/shipments/cancel
   * @param userId - ID của người dùng thực hiện hủy
   * @param dto - Dữ liệu hủy vận đơn (orderId, orderShipmentId, cancelReason)
   * @returns Vận đơn đã được hủy
   */
  @Post("cancel")
  async cancel(
    @CurrentUserInfo() user: User,
    @Body() dto: CancelShipmentDto,
  ) {
    return this.cancelShipment.execute(user, dto);
  }

  /**
   * In nhãn vận đơn
   * POST /orders/shipments/print-label
   * @param dto - Dữ liệu in nhãn (shipmentId, configId, v.v.)
   * @returns Thông tin nhãn vận đơn để in
   */
  @Post("print-label")
  async printLabel(@Body() dto: PrintShipmentLabelDto) {
    return this.printShipmentLabel.execute(dto);
  }

  /**
   * Cập nhật trạng thái vận đơn
   * POST /orders/shipments/:id/status
   * @param userId - ID của người dùng thực hiện cập nhật
   * @param id - ID của vận đơn cần cập nhật
   * @param dto - Dữ liệu trạng thái mới
   * @returns Vận đơn đã được cập nhật trạng thái
   */
  @Post(":id/status")
  async updateStatus(
    @CurrentUserInfo() user: User,
    @Param("id") id: string,
    @Body() dto: UpdateShipmentStatusDto,
  ) {
    return this.updateShipmentStatus.execute(id, user, dto);
  }
}
