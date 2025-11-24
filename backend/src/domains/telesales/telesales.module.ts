import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { BullModule } from "@nestjs/bullmq";
import { TelesalesService } from "./telesales.service";
import { TelesalesController } from "./telesales.controller";
import { TelesalesTaskStatusService } from "./telesales-task-status.service";
import { TelesalesTaskStatusController } from "./telesales-task-status.controller";
import { TelesalesTaskActivityService } from "./telesales-task-activity.service";
import { TelesalesTaskActivityController } from "./telesales-task-activity.controller";
import { TelesalesTaskEntity } from "./entities/telesales-task.entity";
import { TelesalesTaskActivityEntity } from "./entities/telesales-task-activity.entity";
import { TelesalesTaskLogEntity } from "./entities/telesales-task-log.entity";
import { TelesalesTaskStatusEntity } from "./entities/telesales-task-status.entity";
import { TelesalesTaskActionEntity } from "./entities/telesales-task-action.entity";
import { TelesalesTaskRepository } from "./repositories/telesales-task.repository";
import { TelesalesTaskActivityRepository } from "./repositories/telesales-task-activity.repository";
import { TelesalesTaskLogRepository } from "./repositories/telesales-task-log.repository";
import { TelesalesTaskStatusRepository } from "./repositories/telesales-task-status.repository";
import {
  TelesalesTaskRepositoryToken,
  TelesalesTaskActivityRepositoryToken,
  TelesalesTaskLogRepositoryToken,
  TelesalesTaskStatusRepositoryToken,
  TelesalesTaskActionRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { User } from "../users/entities/user.entity";
import { CustomerEntity } from "../customers/entities/customer.entity";
import { TelesalesRoundRobinStateEntity } from "./entities/telesales-round-robin-state.entity";
import { TelesalesTaskActionService } from "./telesales-task-action.service";
import { TelesalesTaskActionController } from "./telesales-task-action.controller";
import { TelesalesTaskActionRepository } from "./repositories/telesales-task-action.repository";
import { TelesalesFlowAssignmentEntity } from "../telesale-flow/entities/telesales-flow-assignment.entity";
import { TelesalesFlowAssignmentGroupEntity } from "../telesale-flow/entities/telesales-flow-assignment-group.entity";
import { TelesalesFlowAssignmentProductEntity } from "../telesale-flow/entities/telesales-flow-assignment-product.entity";
import { ProductEntity } from "../products/entities/product.entity";
import { ProductCategoryEntity } from "../products/entities/product-category.entity";
import { UserGroupEntity } from "../user-groups/entities/user-group.entity"
import { UserGroupMemberEntity } from "../user-groups/entities/user-group-member.entity";
import { UserGroupsModule } from "../user-groups/user-groups.module";
import { OrderEntity } from "../orders/entities/order.entity";
import { OrderItemEntity } from "../orders/entities/order-item.entity";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { TelesalesTaskSchedulerService } from "./services/telesales-task-scheduler.service";
import { QueueConfigs } from "src/interfaces/queue/configs/queue.config";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TelesalesTaskEntity,
      TelesalesTaskActivityEntity,
      TelesalesTaskLogEntity,
      TelesalesTaskStatusEntity,
      TelesalesTaskActionEntity,
      TelesalesRoundRobinStateEntity,
      User,
      CustomerEntity,
      TelesalesFlowAssignmentEntity,
      TelesalesFlowAssignmentGroupEntity,
      TelesalesFlowAssignmentProductEntity,
      ProductEntity,
      ProductCategoryEntity,
      UserGroupEntity,
      UserGroupMemberEntity,
      OrderEntity,
      OrderItemEntity,
    ]),
    UserGroupsModule,
    ProducersModule,
    BullModule.registerQueue(...QueueConfigs.filter((q) => q.name === "telesale")),
  ],
  controllers: [
    TelesalesController,
    TelesalesTaskStatusController,
    TelesalesTaskActivityController,
    TelesalesTaskActionController,
  ],
  providers: [
    TelesalesService,
    TelesalesTaskStatusService,
    TelesalesTaskActivityService,
    TelesalesTaskActionService,
    TelesalesTaskSchedulerService,
    {
      provide: TelesalesTaskRepositoryToken,
      useClass: TelesalesTaskRepository,
    },
    {
      provide: TelesalesTaskActivityRepositoryToken,
      useClass: TelesalesTaskActivityRepository,
    },
    {
      provide: TelesalesTaskLogRepositoryToken,
      useClass: TelesalesTaskLogRepository,
    },
    {
      provide: TelesalesTaskStatusRepositoryToken,
      useClass: TelesalesTaskStatusRepository,
    },
    {
      provide: TelesalesTaskActionRepositoryToken,
      useClass: TelesalesTaskActionRepository,
    },
  ],
  exports: [
    TelesalesService,
    TelesalesTaskStatusService,
    TelesalesTaskActivityRepositoryToken,
  ],
})
export class TelesalesModule {}
