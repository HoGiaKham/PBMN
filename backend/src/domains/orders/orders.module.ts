import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { OrdersController } from "./orders.controller";
import { OrdersService } from "./orders.service";
import { OrderEntity } from "./entities/order.entity";
import { OrderItemEntity } from "./entities/order-item.entity";
import { CustomersModule } from "../customers/customers.module";
import { TelesalesTaskEntity } from "../telesales/domain/entities/telesales-task.entity";
import { TelesalesTaskLogEntity } from "../telesales/domain/entities/telesales-task-log.entity";
import { CustomerEntity } from "../customers/entities/customer.entity";
import { TelesalesTaskLogRepository } from "../telesales/domain/repositories/telesales-task-log.repository";
import { TelesalesTaskLogRepositoryToken } from "src/shared/tokens/di.tokens";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      OrderEntity,
      OrderItemEntity,
      TelesalesTaskEntity,
      TelesalesTaskLogEntity,
      CustomerEntity,
    ]),
    CustomersModule,
  ],
  controllers: [OrdersController],
  providers: [
    OrdersService,
    {
      provide: TelesalesTaskLogRepositoryToken,
      useClass: TelesalesTaskLogRepository,
    },
  ],
  exports: [OrdersService],
})
export class OrdersModule {}
