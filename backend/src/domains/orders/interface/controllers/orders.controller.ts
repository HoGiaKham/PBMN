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
import { CurrentUserInfo } from "src/common/decorators/current-user-info.decorator";
import { User } from "../../../users/entities/user.entity";
import { CurrentUserId } from "src/common/decorators";
import { CreateOrderDto } from "../../application/dto/create-order.dto";
import { UpdateOrderDto } from "../../application/dto/update-order.dto";
import { UpdateOrderStatusDto } from "../../application/dto/update-order-status.dto";
import { GetOrderDto } from "../../application/dto/get-order.dto";
import { OrderStatisticsResponse } from "../../application/dto/order-statistics-response.dto";
import { GetOrderStatisticsDto } from "../../application/dto/get-order-statistics.dto";
import { OrderDashboardResponse } from "../../application/dto/order-dashboard-response.dto";
import { GetOrderDashboardDto } from "../../application/dto/get-order-dashboard.dto";
import { LookupOrdersDto } from "../../application/dto/lookup-orders.dto";
import { CreateOrderUseCase } from "../../application/use-cases/create-order.usecase";
import { FindOrdersUseCase } from "../../application/use-cases/find-orders.usecase";
import { FindOrderByIdUseCase } from "../../application/use-cases/find-order-by-id.usecase";
import { FindOrdersByConversationIdUseCase } from "../../application/use-cases/find-orders-by-conversation-id.usecase";
import { FindOrdersByCustomerIdUseCase } from "../../application/use-cases/find-orders-by-customer-id.usecase";
import { LookupOrdersUseCase } from "../../application/use-cases/lookup-orders.usecase";
import { UpdateOrderUseCase } from "../../application/use-cases/update-order.usecase";
import { UpdateOrderStatusUseCase } from "../../application/use-cases/update-order-status.usecase";
import { DeleteOrderUseCase } from "../../application/use-cases/delete-order.usecase";
import { GetOrderStatisticsUseCase } from "../../application/use-cases/get-order-statistics.usecase";
import { GetOrderDashboardUseCase } from "../../application/use-cases/get-order-dashboard.usecase";
import { CreateOrUpdateOrderUseCase } from "../../application/use-cases/create-or-update-order.usecase";
import { CreateOrUpdateOrderDto } from "../../application/dto/create-or-update-order.dto";

@Controller("orders")
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(
    private readonly createOrder: CreateOrderUseCase,
    private readonly findOrders: FindOrdersUseCase,
    private readonly findOrderById: FindOrderByIdUseCase,
    private readonly findOrdersByConversationId: FindOrdersByConversationIdUseCase,
    private readonly findOrdersByCustomerId: FindOrdersByCustomerIdUseCase,
    private readonly lookupOrders: LookupOrdersUseCase,
    private readonly updateOrder: UpdateOrderUseCase,
    private readonly updateOrderStatus: UpdateOrderStatusUseCase,
    private readonly deleteOrder: DeleteOrderUseCase,
    private readonly getOrderStatistics: GetOrderStatisticsUseCase,
    private readonly getOrderDashboard: GetOrderDashboardUseCase,
    private readonly createOrUpdateOrder: CreateOrUpdateOrderUseCase,
  ) {}

  @Post()
  async createOrUpdate(@CurrentUserInfo() user: User, @Body() dto: CreateOrUpdateOrderDto) {
    return this.createOrUpdateOrder.execute(user.id, dto);
  }

  @Get()
  async findAll(
    @CurrentUserId() userId: string,
    @Query() payload: GetOrderDto,
  ) {
    return this.findOrders.execute(payload);
  }
  
  @Get("statistics")
  async getStatistics(
    @CurrentUserId() userId: string,
    @Query() payload: GetOrderStatisticsDto,
  ): Promise<OrderStatisticsResponse> {
    return this.getOrderStatistics.execute(payload);
  }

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

  @Get("conversation/:conversationId")
  async findByConversationId(@Param("conversationId") conversationId: string) {
    return this.findOrdersByConversationId.execute(conversationId);
  }

  @Get("customer/:customerId")
  async findByCustomerId(@Param("customerId") customerId: string) {
    return this.findOrdersByCustomerId.execute(customerId);
  }

  @Get(":id")
  async findById(@Param("id") id: string) {
    return this.findOrderById.execute(id);
  }

  // Keep PUT for backward compatibility, but recommend using POST createOrUpdate
  @Put(":id")
  async update(
    @Param("id") id: string,
    @CurrentUserInfo() user: User,
    @Body() dto: UpdateOrderDto,
  ) {
    return this.updateOrder.execute(id, user.id, dto);
  }

  @Put(":id/status")
  async updateStatus(
    @Param("id") id: string,
    @CurrentUserInfo() user: User,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.updateOrderStatus.execute(id, user.id, dto);
  }

  @Delete(":id")
  async delete(@Param("id") id: string) {
    await this.deleteOrder.execute(id);
    return { success: true };
  }

}
