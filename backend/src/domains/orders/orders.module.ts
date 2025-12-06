import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { OrdersController } from "./interface/controllers/orders.controller";
import { OrderShipmentsController } from "./interface/controllers/order-shipments.controller";
import { OrderEntity } from "./domain/entities/order.entity";
import { OrderItemEntity } from "./domain/entities/order-item.entity";
import { OrderShipmentEntity } from "./domain/entities/order-shipment.entity";
import { OrderShipmentItemEntity } from "./domain/entities/order-shipment-item.entity";
import { OrderShipmentHistoryEntity } from "./domain/entities/order-shipment-history.entity";
import { CustomersModule } from "../customers/customers.module";
import { IntegrationConfigModule } from "../integration-config/integration-config.module";
import { TelesalesTaskEntity } from "../telesales/domain/entities/telesales-task.entity";
import { TelesalesTaskLogEntity } from "../telesales/domain/entities/telesales-task-log.entity";
import { CustomerEntity } from "../customers/entities/customer.entity";
import { TelesalesTaskLogRepository } from "../telesales/domain/repositories/telesales-task-log.repository";
import {
  OrderRepositoryToken,
  OrderItemRepositoryToken,
  TelesalesTaskLogRepositoryToken,
  OrderShipmentRepositoryToken,
  OrderShipmentHistoryRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { OrderRepository } from "./domain/repositories/order.repository";
import { OrderItemRepository } from "./domain/repositories/order-item.repository";
import { OrderShipmentRepository } from "./domain/repositories/order-shipment.repository";
import { OrderShipmentHistoryRepository } from "./domain/repositories/order-shipment-history.repository";
import { CreateOrderUseCase } from "./application/use-cases/create-order.usecase";
import { FindOrdersUseCase } from "./application/use-cases/find-orders.usecase";
import { FindOrderByIdUseCase } from "./application/use-cases/find-order-by-id.usecase";
import { FindOrdersByConversationIdUseCase } from "./application/use-cases/find-orders-by-conversation-id.usecase";
import { FindOrdersByCustomerIdUseCase } from "./application/use-cases/find-orders-by-customer-id.usecase";
import { LookupOrdersUseCase } from "./application/use-cases/lookup-orders.usecase";
import { UpdateOrderUseCase } from "./application/use-cases/update-order.usecase";
import { UpdateOrderStatusUseCase } from "./application/use-cases/update-order-status.usecase";
import { DeleteOrderUseCase } from "./application/use-cases/delete-order.usecase";
import { GetOrderStatisticsUseCase } from "./application/use-cases/get-order-statistics.usecase";
import { GetOrderDashboardUseCase } from "./application/use-cases/get-order-dashboard.usecase";
import { CreateShipmentUseCase } from "./application/use-cases/create-shipment.usecase";
import { UpdateShipmentUseCase } from "./application/use-cases/update-shipment.usecase";
import { CalculateShippingFeeUseCase } from "./application/use-cases/calculate-shipping-fee.usecase";
import { CalculateMultipleShippingFeeUseCase } from "./application/use-cases/calculate-multiple-shipping-fee.usecase";
import { CancelShipmentUseCase } from "./application/use-cases/cancel-shipment.usecase";
import { CheckCustomerHasOrderUseCase } from "./application/use-cases/check-customer-has-order.usecase";
import { CreateOrUpdateOrderUseCase } from "./application/use-cases/create-or-update-order.usecase";
import { CreateOrUpdateShipmentUseCase } from "./application/use-cases/create-or-update-shipment.usecase";
import { AddressModule } from "../address/address.module";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      OrderEntity,
      OrderItemEntity,
      OrderShipmentEntity,
      OrderShipmentItemEntity,
      OrderShipmentHistoryEntity,
      TelesalesTaskEntity,
      TelesalesTaskLogEntity,
      CustomerEntity,
    ]),
    CustomersModule,
    IntegrationConfigModule,
    AddressModule,
  ],
  controllers: [OrdersController, OrderShipmentsController],
  providers: [
    {
      provide: OrderRepositoryToken,
      useClass: OrderRepository,
    },
    {
      provide: OrderItemRepositoryToken,
      useClass: OrderItemRepository,
    },
    {
      provide: OrderShipmentRepositoryToken,
      useClass: OrderShipmentRepository,
    },
    {
      provide: OrderShipmentHistoryRepositoryToken,
      useClass: OrderShipmentHistoryRepository,
    },
    {
      provide: TelesalesTaskLogRepositoryToken,
      useClass: TelesalesTaskLogRepository,
    },
    CreateOrderUseCase,
    FindOrdersUseCase,
    FindOrderByIdUseCase,
    FindOrdersByConversationIdUseCase,
    FindOrdersByCustomerIdUseCase,
    LookupOrdersUseCase,
    UpdateOrderUseCase,
    UpdateOrderStatusUseCase,
    DeleteOrderUseCase,
    GetOrderStatisticsUseCase,
    GetOrderDashboardUseCase,
    CreateShipmentUseCase,
    UpdateShipmentUseCase,
    CalculateShippingFeeUseCase,
    CalculateMultipleShippingFeeUseCase,
    CancelShipmentUseCase,
    CheckCustomerHasOrderUseCase,
    CreateOrUpdateOrderUseCase,
    CreateOrUpdateShipmentUseCase,
  ],
  exports: [
    OrderRepositoryToken,
    OrderItemRepositoryToken,
    OrderShipmentRepositoryToken,
    FindOrderByIdUseCase,
    FindOrdersByCustomerIdUseCase,
    CreateOrderUseCase,
    UpdateOrderUseCase,
    CheckCustomerHasOrderUseCase,
  ],
})
export class OrdersModule {}
