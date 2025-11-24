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
import { OrdersService } from "./orders.service";
import { CreateOrderDto } from "./dto/create-order.dto";
import { UpdateOrderDto } from "./dto/update-order.dto";
import { UpdateOrderStatusDto } from "./dto/update-order-status.dto";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserInfo } from "src/common/decorators/current-user-info.decorator";
import { User } from "../users/entities/user.entity";
import { GetOrderDto } from "./dto/get-order.dto";
import { CurrentUserId } from "src/common/decorators";
import { OrderStatisticsResponse } from "./dto/order-statistics-response.dto";
import { GetOrderStatisticsDto } from "./dto/get-order-statistics.dto";
import { OrderDashboardResponse } from "./dto/order-dashboard-response.dto";
import { GetOrderDashboardDto } from "./dto/get-order-dashboard.dto";
import { LookupOrdersDto } from "./dto/lookup-orders.dto";

@Controller("orders")
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  async create(@CurrentUserInfo() user: User, @Body() dto: CreateOrderDto) {
    return this.ordersService.create(user.id, dto);
  }

  @Get()
  async findAll(
    @CurrentUserId() userId: string,
    @Query() payload: GetOrderDto,
  ) {
    return this.ordersService.findAll(userId, payload);
  }
  
  @Get("statistics")
  async getStatistics(
    @CurrentUserId() userId: string,
    @Query() payload: GetOrderStatisticsDto,
  ): Promise<OrderStatisticsResponse> {
    return this.ordersService.getStatistics(userId, payload);
  }

  @Get("dashboard")
  async getDashboard(
    @CurrentUserId() userId: string,
    @Query() payload: GetOrderDashboardDto,
  ): Promise<OrderDashboardResponse> {
    return this.ordersService.getDashboard(userId, payload);
  }

  /**
   * Tra cứu đơn hàng theo phone, psid, hoặc conversationId
   * GET /orders/lookup?phone=...&psid=...&conversationId=...
   * Phải đặt trước route :id để tránh conflict
   */
  @Get("lookup")
  async lookupOrders(@Query() dto: LookupOrdersDto) {
    return this.ordersService.lookupOrders(dto);
  }

  @Get("conversation/:conversationId")
  async findByConversationId(@Param("conversationId") conversationId: string) {
    return this.ordersService.findByConversationId(conversationId);
  }

  @Get("customer/:customerId")
  async findByCustomerId(@Param("customerId") customerId: string) {
    return this.ordersService.findByCustomerId(customerId);
  }

  @Get(":id")
  async findById(@Param("id") id: string) {
    return this.ordersService.findById(id);
  }

  @Put(":id")
  async update(
    @Param("id") id: string,
    @CurrentUserInfo() user: User,
    @Body() dto: UpdateOrderDto,
  ) {
    return this.ordersService.update(id, user.id, dto);
  }

  @Put(":id/status")
  async updateStatus(
    @Param("id") id: string,
    @CurrentUserInfo() user: User,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateStatus(id, user.id, dto);
  }

  @Delete(":id")
  async delete(@Param("id") id: string) {
    await this.ordersService.delete(id);
    return { success: true };
  }

}
