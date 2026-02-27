import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import {
  OrderItemRepositoryToken,
  OrderRepositoryToken,
  OrderShipmentHistoryRepositoryToken,
  OrderShipmentRepositoryToken,
  OrderHistoryRepositoryToken,
  TelesalesTaskLogRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { AddressModule } from "../address/address.module";
import { CustomersModule } from "../customers/customers.module";
import { CustomerEntity } from "../customers/domain/entities/customer.entity";
import { IntegrationConfigModule } from "../integration-config/integration-config.module";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { TelesalesTaskLogEntity } from "../telesales/domain/entities/telesales-task-log.entity";
import { TelesalesTaskEntity } from "../telesales/domain/entities/telesales-task.entity";
import { TelesalesTaskLogRepository } from "../telesales/domain/repositories/telesales-task-log.repository";
import { User } from "../users/domain/entities/user.entity";
import { CalculateMultipleShippingFeeUseCase } from "./application/use-cases/calculate-multiple-shipping-fee.usecase";
import { CalculateShippingFeeUseCase } from "./application/use-cases/calculate-shipping-fee.usecase";
import { CancelShipmentUseCase } from "./application/use-cases/cancel-shipment.usecase";
import { CheckCustomerHasOrderUseCase } from "./application/use-cases/check-customer-has-order.usecase";
import { CreateOrUpdateOrderUseCase } from "./application/use-cases/create-or-update-order.usecase";
import { CreateOrUpdateShipmentUseCase } from "./application/use-cases/create-or-update-shipment.usecase";
import { SendShipmentToProviderUseCase } from "./application/use-cases/send-shipment-to-provider.usecase";
import { PrintShipmentLabelUseCase } from "./application/use-cases/print-shipment-label.usecase";
import { DeleteOrderUseCase } from "./application/use-cases/delete-order.usecase";
import { FindOrderByIdUseCase } from "./application/use-cases/find-order-by-id.usecase";
import { FindOrdersByConversationIdUseCase } from "./application/use-cases/find-orders-by-conversation-id.usecase";
import { FindOrdersByCustomerIdUseCase } from "./application/use-cases/find-orders-by-customer-id.usecase";
import { FindOrdersUseCase } from "./application/use-cases/find-orders.usecase";
import { GetOrderDashboardUseCase } from "./application/use-cases/get-order-dashboard.usecase";
import { GetOrderStatisticsUseCase } from "./application/use-cases/get-order-statistics.usecase";
import { LookupOrdersUseCase } from "./application/use-cases/lookup-orders.usecase";
import { UpdateOrderStatusUseCase } from "./application/use-cases/update-order-status.usecase";
import { FindShipmentByIdUseCase } from "./application/use-cases/find-shipment-by-id.usecase";
import { FindShipmentsByOrderIdUseCase } from "./application/use-cases/find-shipments-by-order-id.usecase";
import { UpdateShipmentStatusUseCase } from "./application/use-cases/update-shipment-status.usecase";
import { UpdateShipmentWebhookUseCase } from "./application/use-cases/update-shipment-webhook.usecase";
import { FindOrderHistoryUseCase } from "./application/use-cases/find-order-history.usecase";
import { CreateInternalNoteUseCase } from "./application/use-cases/create-internal-note.usecase";
import { UpdateOrderItemUseCase } from "./application/use-cases/update-order-item.usecase";
import { UpdateOrderShippingUseCase } from "./application/use-cases/update-order-shipping.usecase";
import { OrderItemEntity } from "./domain/entities/order-item.entity";
import { OrderShipmentHistoryEntity } from "./domain/entities/order-shipment-history.entity";
import { OrderShipmentItemEntity } from "./domain/entities/order-shipment-item.entity";
import { OrderShipmentEntity } from "./domain/entities/order-shipment.entity";
import { OrderEntity } from "./domain/entities/order.entity";
import { OrderHistoryEntity } from "./domain/entities/order-history.entity";
import { OrderItemRepository } from "./domain/repositories/order-item.repository";
import { OrderShipmentHistoryRepository } from "./domain/repositories/order-shipment-history.repository";
import { OrderShipmentRepository } from "./domain/repositories/order-shipment.repository";
import { OrderRepository } from "./domain/repositories/order.repository";
import { OrderHistoryRepository } from "./domain/repositories/order-history.repository";
import { OrderShipmentsController } from "./interface/controllers/order-shipments.controller";
import { OrdersController } from "./interface/controllers/orders.controller";
import { ExcelReportOrderUseCase } from "./application/use-cases/excel-report-order.usecase";
import { GetOrderProductStatisticsUseCase } from "./application/use-cases/get-order-product-statistics.usecase";
import { AccountingModule } from "../accounting/accounting.module";
import { UpdateOrderPaymentUseCase } from "./application/use-cases/update-order-payment.usecase";
import { ProcessOrderConversionUseCase } from "./application/use-cases/process-order-conversion.usecase";
import { FacebookConversionModule } from "../facebook-domain/facebook-conversion/facebook-conversion.module";
import { AccountChannel } from "src/domains/channels/domain/entities/account-channel.entity";
import { InventoryModule } from "../inventory/inventory.module";
@Module({
  imports: [
    TypeOrmModule.forFeature([
      OrderEntity,
      OrderItemEntity,
      OrderShipmentEntity,
      OrderShipmentItemEntity,
      OrderShipmentHistoryEntity,
      OrderHistoryEntity,
      TelesalesTaskEntity,
      TelesalesTaskLogEntity,
      CustomerEntity,
      User,
      AccountChannel,
    ]),
    CustomersModule,
    IntegrationConfigModule,
    AddressModule,
    ProducersModule,
    AccountingModule,
    FacebookConversionModule,
    InventoryModule,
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
      provide: OrderHistoryRepositoryToken,
      useClass: OrderHistoryRepository,
    },
    {
      provide: TelesalesTaskLogRepositoryToken,
      useClass: TelesalesTaskLogRepository,
    },
    CreateOrUpdateOrderUseCase,
    FindOrdersUseCase,
    FindOrderByIdUseCase,
    FindOrdersByConversationIdUseCase,
    FindOrdersByCustomerIdUseCase,
    LookupOrdersUseCase,
    UpdateOrderStatusUseCase,
    DeleteOrderUseCase,
    GetOrderStatisticsUseCase,
    GetOrderDashboardUseCase,
    CalculateShippingFeeUseCase,
    CalculateMultipleShippingFeeUseCase,
    CancelShipmentUseCase,
    CheckCustomerHasOrderUseCase,
    CreateOrUpdateShipmentUseCase,
    SendShipmentToProviderUseCase,
    FindShipmentByIdUseCase,
    FindShipmentsByOrderIdUseCase,
    PrintShipmentLabelUseCase,
    UpdateShipmentStatusUseCase,
    UpdateShipmentWebhookUseCase,
    FindOrderHistoryUseCase,
    CreateInternalNoteUseCase,
    UpdateOrderShippingUseCase,
    UpdateOrderItemUseCase,
    ExcelReportOrderUseCase,
    GetOrderProductStatisticsUseCase,
    UpdateOrderPaymentUseCase,
    ProcessOrderConversionUseCase,
  ],
  exports: [
    OrderRepositoryToken,
    OrderItemRepositoryToken,
    OrderShipmentRepositoryToken,
    FindOrderByIdUseCase,
    FindOrdersByCustomerIdUseCase,
    CheckCustomerHasOrderUseCase,
    UpdateShipmentWebhookUseCase,
  ],
})
export class OrdersModule { }
