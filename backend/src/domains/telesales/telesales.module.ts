import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { TELESALE_QUEUE_CONFIG } from "src/interfaces/queue/configs/queue.config";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import {
  TelesalesTaskActionRepositoryToken,
  TelesalesTaskActivityRepositoryToken,
  TelesalesTaskLogRepositoryToken,
  TelesalesTaskRepositoryToken,
  TelesalesTaskStatusRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { BlacklistModule } from "../blacklist/blacklist.module";
import { ChannelsModule } from "../channels/channels.module";
import { AccountChannel } from "../channels/domain/entities/account-channel.entity";
import { Channel } from "../channels/domain/entities/channel.entity";
import { CustomersModule } from "../customers/customers.module";
import { CustomerEntity } from "../customers/domain/entities/customer.entity";
import { NotificationsModule } from "../notifications/notifications.module";
import { OrderItemEntity } from "../orders/domain/entities/order-item.entity";
import { OrderEntity } from "../orders/domain/entities/order.entity";
import { OrdersModule } from "../orders/orders.module";
import { ProductCategoryEntity } from "../products/domain/entities/product-category.entity";
import { ProductEntity } from "../products/domain/entities/product.entity";
import { ProductsModule } from "../products/products.module";
import { TelesalesFlowAssignmentChannelEntity } from "../telesale-flow/domain/entities/telesales-flow-assignment-channel.entity";
import { TelesalesFlowAssignmentGroupEntity } from "../telesale-flow/domain/entities/telesales-flow-assignment-group.entity";
import { TelesalesFlowAssignmentProductEntity } from "../telesale-flow/domain/entities/telesales-flow-assignment-product.entity";
import { TelesalesFlowAssignmentUserEntity } from "../telesale-flow/domain/entities/telesales-flow-assignment-user.entity";
import { TelesalesFlowAssignmentEntity } from "../telesale-flow/domain/entities/telesales-flow-assignment.entity";
import { TelesalesFlowAssignmentModule } from "../telesale-flow/telesales-flow-assignment.module";
import { TelesalesFlowDataEntity } from "../telesales-flow-data/domain/entities/telesales-flow-data.entity";
import { TelesalesFlowDataModule } from "../telesales-flow-data/telesales-flow-data.module";
import { UserGroupMemberEntity } from "../user-groups/domain/entities/user-group-member.entity";
import { UserGroupEntity } from "../user-groups/domain/entities/user-group.entity";
import { UserGroupsModule } from "../user-groups/user-groups.module";
import { User } from "../users/domain/entities/user.entity";
import { UsersModule } from "../users/users.module";
import { CheckAndReassignUserUseCase } from "./application/use-cases/check-and-reassign-user.usecase";
import { CreateFollowUpTelesalesTaskUseCase } from "./application/use-cases/create-follow-up-telesales-task.usecase";
import { CreateNewTelesalesTaskUseCase } from "./application/use-cases/create-new-telesales-task.usecase";
import { CreateScheduledActionLogUseCase } from "./application/use-cases/create-scheduled-action-log.usecase";
import { CreateTelesalesTaskActionUseCase } from "./application/use-cases/create-telesales-task-action.usecase";
import { CreateTelesalesTaskActivityUseCase } from "./application/use-cases/create-telesales-task-activity.usecase";
import { CreateTelesalesTaskLogUseCase } from "./application/use-cases/create-telesales-task-log.usecase";
import { CreateTelesalesTaskNoteUseCase } from "./application/use-cases/create-telesales-task-note.usecase";
import { CreateTelesalesTaskStatusUseCase } from "./application/use-cases/create-telesales-task-status.usecase";
import { CreateTelesalesTaskUseCase } from "./application/use-cases/create-telesales-task.usecase";
import { DeleteScheduledActionFromMetadataUseCase } from "./application/use-cases/delete-scheduled-action-from-metadata.usecase";
import { DeleteTelesalesTaskActionUseCase } from "./application/use-cases/delete-telesales-task-action.usecase";
import { DeleteTelesalesTaskActivityUseCase } from "./application/use-cases/delete-telesales-task-activity.usecase";
import { DeleteTelesalesTaskStatusUseCase } from "./application/use-cases/delete-telesales-task-status.usecase";
import { DeleteTelesalesTasksUseCase } from "./application/use-cases/delete-telesales-tasks.usecase";
import { DetermineCustomerUseCase } from "./application/use-cases/determine-customer.usecase";
import { DetermineGroupUseCase } from "./application/use-cases/determine-group.usecase";
import { DetermineInitialStatusUseCase } from "./application/use-cases/determine-initial-status.usecase";
import { DetermineTaskUseCase } from "./application/use-cases/determine-task.usecase";
import { ExecuteScheduledActionImmediatelyUseCase } from "./application/use-cases/execute-scheduled-action-immediately.usecase";
import { FindNextUserForRoundRobinUseCase } from "./application/use-cases/find-next-user-for-round-robin.usecase";
import { FindTelesalesTaskActionsUseCase } from "./application/use-cases/find-telesales-task-actions.usecase";
import { FindTelesalesTaskActivitiesByFromStatusIdUseCase } from "./application/use-cases/find-telesales-task-activities-by-from-status-id.usecase";
import { FindTelesalesTaskActivitiesUseCase } from "./application/use-cases/find-telesales-task-activities.usecase";
import { FindTelesalesTaskActivityByIdUseCase } from "./application/use-cases/find-telesales-task-activity-by-id.usecase";
import { FindTelesalesTaskByIdUseCase } from "./application/use-cases/find-telesales-task-by-id.usecase";
import { FindTelesalesTaskLogsUseCase } from "./application/use-cases/find-telesales-task-logs.usecase";
import { FindTelesalesTaskStatusByCodeUseCase } from "./application/use-cases/find-telesales-task-status-by-code.usecase";
import { FindTelesalesTaskStatusByIdUseCase } from "./application/use-cases/find-telesales-task-status-by-id.usecase";
import { FindTelesalesTaskStatusesWithoutPaginationUseCase } from "./application/use-cases/find-telesales-task-statuses-without-pagination.usecase";
import { FindTelesalesTaskStatusesUseCase } from "./application/use-cases/find-telesales-task-statuses.usecase";
import { FindTelesalesTasksByMarketingUseCase } from "./application/use-cases/find-telesales-tasks-by-marketing.usecase";
import { FindTelesalesTasksUseCase } from "./application/use-cases/find-telesales-tasks.usecase";
import { FindUserRecentActivitiesUseCase } from "./application/use-cases/find-user-recent-activities.usecase";
import { GetTelesalesTaskStatisticsUseCase } from "./application/use-cases/get-telesales-task-statistics.usecase";
import { GetTelesalesUserSettingsUseCase } from "./application/use-cases/get-telesales-user-settings.usecase";
import { GetUserChannelsAndFlowDataUseCase } from "./application/use-cases/get-user-channels-and-flow-data.usecase";
import { LookupTelesalesTaskUseCase } from "./application/use-cases/lookup-telesales-task.usecase";
import { PrepareTelesalesTaskDataUseCase } from "./application/use-cases/prepare-telesales-task-data.usecase";
import { RescheduleScheduledActionUseCase } from "./application/use-cases/reschedule-scheduled-action.usecase";
import { ResolveUserPoolUseCase } from "./application/use-cases/resolve-user-pool.usecase";
import { RevertTelesalesTaskToPreviousStatusUseCase } from "./application/use-cases/revert-telesales-task-to-previous-status.usecase";
import { UpdateExistingTelesalesTaskUseCase } from "./application/use-cases/update-existing-telesales-task.usecase";
import { UpdateTelesalesTaskActionUseCase } from "./application/use-cases/update-telesales-task-action.usecase";
import { UpdateTelesalesTaskActivityUseCase } from "./application/use-cases/update-telesales-task-activity.usecase";
import { UpdateTelesalesTaskByOrderUseCase } from "./application/use-cases/update-telesales-task-by-order.usecase";
import { UpdateTelesalesTaskStatusBySchedulerUseCase } from "./application/use-cases/update-telesales-task-status-by-scheduler.usecase";
import { UpdateTelesalesTaskStatusConfigUseCase } from "./application/use-cases/update-telesales-task-status-config.usecase";
import { UpdateTelesalesTaskStatusUseCase } from "./application/use-cases/update-telesales-task-status.usecase";
import { UpdateTelesalesTaskUseCase } from "./application/use-cases/update-telesales-task.usecase";
import { TelesalesRoundRobinStateEntity } from "./domain/entities/telesales-round-robin-state.entity";
import { TelesalesTaskActionEntity } from "./domain/entities/telesales-task-action.entity";
import { TelesalesTaskActivityEntity } from "./domain/entities/telesales-task-activity.entity";
import { TelesalesTaskLogEntity } from "./domain/entities/telesales-task-log.entity";
import { TelesalesTaskStatusEntity } from "./domain/entities/telesales-task-status.entity";
import { TelesalesTaskEntity } from "./domain/entities/telesales-task.entity";
import { TelesalesTaskActionRepository } from "./domain/repositories/telesales-task-action.repository";
import { TelesalesTaskActivityRepository } from "./domain/repositories/telesales-task-activity.repository";
import { TelesalesTaskLogRepository } from "./domain/repositories/telesales-task-log.repository";
import { TelesalesTaskStatusRepository } from "./domain/repositories/telesales-task-status.repository";
import { TelesalesTaskRepository } from "./domain/repositories/telesales-task.repository";
import { TelesalesTaskActionController } from "./interface/controllers/telesales-task-action.controller";
import { TelesalesTaskActivityController } from "./interface/controllers/telesales-task-activity.controller";
import { TelesalesTaskStatusController } from "./interface/controllers/telesales-task-status.controller";
import { TelesalesController } from "./interface/controllers/telesales.controller";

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
      TelesalesFlowAssignmentUserEntity,
      ProductEntity,
      ProductCategoryEntity,
      UserGroupEntity,
      UserGroupMemberEntity,
      OrderEntity,
      OrderItemEntity,
      TelesalesFlowDataEntity,
      TelesalesFlowAssignmentChannelEntity,
      Channel,
      AccountChannel,
    ]),
    UserGroupsModule,
    UsersModule,
    CustomersModule,
    NotificationsModule,
    TelesalesFlowAssignmentModule,
    TelesalesFlowDataModule,
    ChannelsModule,
    BlacklistModule,
    ProducersModule,
    OrdersModule,
    ProductsModule,
    BullModule.registerQueue(TELESALE_QUEUE_CONFIG),
  ],
  controllers: [
    TelesalesController,
    TelesalesTaskStatusController,
    TelesalesTaskActivityController,
    TelesalesTaskActionController,
  ],
  providers: [
    ResolveUserPoolUseCase,
    DetermineInitialStatusUseCase,
    CreateTelesalesTaskUseCase,
    FindTelesalesTasksUseCase,
    FindTelesalesTasksByMarketingUseCase,
    UpdateTelesalesTaskUseCase,
    UpdateTelesalesTaskStatusUseCase,
    CreateTelesalesTaskNoteUseCase,
    FindTelesalesTaskByIdUseCase,
    FindTelesalesTaskLogsUseCase,
    FindUserRecentActivitiesUseCase,
    DeleteScheduledActionFromMetadataUseCase,
    UpdateTelesalesTaskStatusBySchedulerUseCase,
    CreateScheduledActionLogUseCase,
    FindTelesalesTaskActivityByIdUseCase,
    CreateTelesalesTaskLogUseCase,
    CreateFollowUpTelesalesTaskUseCase,
    ExecuteScheduledActionImmediatelyUseCase,
    RescheduleScheduledActionUseCase,
    UpdateTelesalesTaskByOrderUseCase,
    RevertTelesalesTaskToPreviousStatusUseCase,
    FindTelesalesTaskActivityByIdUseCase,
    FindNextUserForRoundRobinUseCase,
    PrepareTelesalesTaskDataUseCase,
    CheckAndReassignUserUseCase,
    UpdateExistingTelesalesTaskUseCase,
    CreateNewTelesalesTaskUseCase,
    DetermineCustomerUseCase,
    DetermineGroupUseCase,
    DetermineTaskUseCase,
    LookupTelesalesTaskUseCase,
    GetTelesalesUserSettingsUseCase,
    GetTelesalesTaskStatisticsUseCase,
    GetUserChannelsAndFlowDataUseCase,
    CreateTelesalesTaskActionUseCase,
    UpdateTelesalesTaskActionUseCase,
    DeleteTelesalesTaskActionUseCase,
    FindTelesalesTaskActionsUseCase,
    CreateTelesalesTaskActivityUseCase,
    UpdateTelesalesTaskActivityUseCase,
    DeleteTelesalesTaskActivityUseCase,
    UpdateTelesalesTaskActivityUseCase,
    FindTelesalesTaskActivitiesUseCase,
    FindTelesalesTaskActivityByIdUseCase,
    FindTelesalesTaskActivitiesByFromStatusIdUseCase,
    CreateTelesalesTaskStatusUseCase,
    UpdateTelesalesTaskStatusUseCase,
    UpdateTelesalesTaskStatusConfigUseCase,
    DeleteTelesalesTaskStatusUseCase,
    DeleteTelesalesTasksUseCase,
    FindTelesalesTaskStatusesUseCase,
    FindTelesalesTaskStatusesWithoutPaginationUseCase,
    FindTelesalesTaskStatusByIdUseCase,
    FindTelesalesTaskStatusByCodeUseCase,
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
    TelesalesTaskActivityRepositoryToken,
    TelesalesTaskLogRepositoryToken,
    ResolveUserPoolUseCase,
    DetermineInitialStatusUseCase,
    FindTelesalesTaskByIdUseCase,
    FindTelesalesTaskActivityByIdUseCase,
    UpdateTelesalesTaskUseCase,
    CreateTelesalesTaskUseCase,
    DeleteScheduledActionFromMetadataUseCase,
    UpdateTelesalesTaskStatusBySchedulerUseCase,
    CreateScheduledActionLogUseCase,
    CreateTelesalesTaskLogUseCase,
    FindNextUserForRoundRobinUseCase,
    PrepareTelesalesTaskDataUseCase,
    CheckAndReassignUserUseCase,
    UpdateExistingTelesalesTaskUseCase,
    CreateNewTelesalesTaskUseCase,
    CreateFollowUpTelesalesTaskUseCase,
    UpdateTelesalesTaskByOrderUseCase,
  ],
})
export class TelesalesModule { }
