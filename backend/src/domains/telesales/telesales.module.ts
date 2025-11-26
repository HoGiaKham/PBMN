import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { BullModule } from "@nestjs/bullmq";
import { TelesalesController } from "./interface/controllers/telesales.controller";
import { TelesalesTaskStatusController } from "./interface/controllers/telesales-task-status.controller";
import { TelesalesTaskActivityController } from "./interface/controllers/telesales-task-activity.controller";
import { TelesalesTaskEntity } from "./domain/entities/telesales-task.entity";
import { TelesalesTaskActivityEntity } from "./domain/entities/telesales-task-activity.entity";
import { TelesalesTaskLogEntity } from "./domain/entities/telesales-task-log.entity";
import { TelesalesTaskStatusEntity } from "./domain/entities/telesales-task-status.entity";
import { TelesalesTaskActionEntity } from "./domain/entities/telesales-task-action.entity";
import { TelesalesTaskRepository } from "./domain/repositories/telesales-task.repository";
import { TelesalesTaskActivityRepository } from "./domain/repositories/telesales-task-activity.repository";
import { TelesalesTaskLogRepository } from "./domain/repositories/telesales-task-log.repository";
import { TelesalesTaskStatusRepository } from "./domain/repositories/telesales-task-status.repository";
import {
  TelesalesTaskRepositoryToken,
  TelesalesTaskActivityRepositoryToken,
  TelesalesTaskLogRepositoryToken,
  TelesalesTaskStatusRepositoryToken,
  TelesalesTaskActionRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { User } from "../users/entities/user.entity";
import { CustomerEntity } from "../customers/entities/customer.entity";
import { TelesalesRoundRobinStateEntity } from "./domain/entities/telesales-round-robin-state.entity";
import { TelesalesTaskActionController } from "./interface/controllers/telesales-task-action.controller";
import { TelesalesTaskActionRepository } from "./domain/repositories/telesales-task-action.repository";
import { TelesalesFlowAssignmentEntity } from "../telesale-flow/entities/telesales-flow-assignment.entity";
import { TelesalesFlowAssignmentGroupEntity } from "../telesale-flow/entities/telesales-flow-assignment-group.entity";
import { TelesalesFlowAssignmentProductEntity } from "../telesale-flow/entities/telesales-flow-assignment-product.entity";
import { TelesalesFlowAssignmentUserEntity } from "../telesale-flow/entities/telesales-flow-assignment-user.entity";
import { ProductEntity } from "../products/entities/product.entity";
import { ProductCategoryEntity } from "../products/entities/product-category.entity";
import { UserGroupEntity } from "../user-groups/entities/user-group.entity"
import { UserGroupMemberEntity } from "../user-groups/entities/user-group-member.entity";
import { UserGroupsModule } from "../user-groups/user-groups.module";
import { UsersModule } from "../users/users.module";
import { CustomersModule } from "../customers/customers.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { TelesalesFlowAssignmentModule } from "../telesale-flow/telesales-flow-assignment.module";
import { OrderEntity } from "../orders/entities/order.entity";
import { OrderItemEntity } from "../orders/entities/order-item.entity";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { ResolveUserPoolUseCase } from "./application/use-cases/resolve-user-pool.usecase";
import { DetermineInitialStatusUseCase } from "./application/use-cases/determine-initial-status.usecase";
import { CreateTelesalesTaskUseCase } from "./application/use-cases/create-telesales-task.usecase";
import { FindTelesalesTasksUseCase } from "./application/use-cases/find-telesales-tasks.usecase";
import { UpdateTelesalesTaskUseCase } from "./application/use-cases/update-telesales-task.usecase";
import { UpdateTelesalesTaskStatusUseCase } from "./application/use-cases/update-telesales-task-status.usecase";
import { UpdateTelesalesTaskStatusConfigUseCase } from "./application/use-cases/update-telesales-task-status-config.usecase";
import { CreateTelesalesTaskNoteUseCase } from "./application/use-cases/create-telesales-task-note.usecase";
import { FindTelesalesTaskByIdUseCase } from "./application/use-cases/find-telesales-task-by-id.usecase";
import { FindTelesalesTaskLogsUseCase } from "./application/use-cases/find-telesales-task-logs.usecase";
import { DeleteScheduledActionFromMetadataUseCase } from "./application/use-cases/delete-scheduled-action-from-metadata.usecase";
import { UpdateTelesalesTaskStatusBySchedulerUseCase } from "./application/use-cases/update-telesales-task-status-by-scheduler.usecase";
import { CreateScheduledActionLogUseCase } from "./application/use-cases/create-scheduled-action-log.usecase";
import { CreateTelesalesTaskLogUseCase } from "./application/use-cases/create-telesales-task-log.usecase";
import { FindNextUserForRoundRobinUseCase } from "./application/use-cases/find-next-user-for-round-robin.usecase";
import { PrepareTelesalesTaskDataUseCase } from "./application/use-cases/prepare-telesales-task-data.usecase";
import { CheckAndReassignUserUseCase } from "./application/use-cases/check-and-reassign-user.usecase";
import { UpdateExistingTelesalesTaskUseCase } from "./application/use-cases/update-existing-telesales-task.usecase";
import { CreateNewTelesalesTaskUseCase } from "./application/use-cases/create-new-telesales-task.usecase";
import { LookupTelesalesTaskUseCase } from "./application/use-cases/lookup-telesales-task.usecase";
import { GetTelesalesUserSettingsUseCase } from "./application/use-cases/get-telesales-user-settings.usecase";
import { GetTelesalesTaskStatisticsUseCase } from "./application/use-cases/get-telesales-task-statistics.usecase";
import { CreateTelesalesTaskActionUseCase } from "./application/use-cases/create-telesales-task-action.usecase";
import { UpdateTelesalesTaskActionUseCase } from "./application/use-cases/update-telesales-task-action.usecase";
import { DeleteTelesalesTaskActionUseCase } from "./application/use-cases/delete-telesales-task-action.usecase";
import { FindTelesalesTaskActionsUseCase } from "./application/use-cases/find-telesales-task-actions.usecase";
import { CreateTelesalesTaskActivityUseCase } from "./application/use-cases/create-telesales-task-activity.usecase";
import { UpdateTelesalesTaskActivityUseCase } from "./application/use-cases/update-telesales-task-activity.usecase";
import { DeleteTelesalesTaskActivityUseCase } from "./application/use-cases/delete-telesales-task-activity.usecase";
import { FindTelesalesTaskActivitiesUseCase } from "./application/use-cases/find-telesales-task-activities.usecase";
import { FindTelesalesTaskActivitiesByFromStatusIdUseCase } from "./application/use-cases/find-telesales-task-activities-by-from-status-id.usecase";
import { FindTelesalesTaskActivityByIdUseCase } from "./application/use-cases/find-telesales-task-activity-by-id.usecase";
import { CreateFollowUpTelesalesTaskUseCase } from "./application/use-cases/create-follow-up-telesales-task.usecase";
import { ExecuteScheduledActionImmediatelyUseCase } from "./application/use-cases/execute-scheduled-action-immediately.usecase";
import { CreateTelesalesTaskStatusUseCase } from "./application/use-cases/create-telesales-task-status.usecase";
import { DeleteTelesalesTaskStatusUseCase } from "./application/use-cases/delete-telesales-task-status.usecase";
import { FindTelesalesTaskStatusesUseCase } from "./application/use-cases/find-telesales-task-statuses.usecase";
import { FindTelesalesTaskStatusesWithoutPaginationUseCase } from "./application/use-cases/find-telesales-task-statuses-without-pagination.usecase";
import { FindTelesalesTaskStatusByIdUseCase } from "./application/use-cases/find-telesales-task-status-by-id.usecase";
import { FindTelesalesTaskStatusByCodeUseCase } from "./application/use-cases/find-telesales-task-status-by-code.usecase";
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
      TelesalesFlowAssignmentUserEntity,
      ProductEntity,
      ProductCategoryEntity,
      UserGroupEntity,
      UserGroupMemberEntity,
      OrderEntity,
      OrderItemEntity,
    ]),
    UserGroupsModule,
    UsersModule,
    CustomersModule,
    NotificationsModule,
    TelesalesFlowAssignmentModule,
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
    ResolveUserPoolUseCase,
    DetermineInitialStatusUseCase,
    CreateTelesalesTaskUseCase,
    FindTelesalesTasksUseCase,
    UpdateTelesalesTaskUseCase,
    UpdateTelesalesTaskStatusUseCase,
    CreateTelesalesTaskNoteUseCase,
    FindTelesalesTaskByIdUseCase,
    FindTelesalesTaskLogsUseCase,
    DeleteScheduledActionFromMetadataUseCase,
    UpdateTelesalesTaskStatusBySchedulerUseCase,
    CreateScheduledActionLogUseCase,
    FindTelesalesTaskActivityByIdUseCase,
    CreateTelesalesTaskLogUseCase,
    CreateFollowUpTelesalesTaskUseCase,
    ExecuteScheduledActionImmediatelyUseCase,
    FindTelesalesTaskActivityByIdUseCase,
    FindNextUserForRoundRobinUseCase,
    PrepareTelesalesTaskDataUseCase,
    CheckAndReassignUserUseCase,
    UpdateExistingTelesalesTaskUseCase,
    CreateNewTelesalesTaskUseCase,
    LookupTelesalesTaskUseCase,
    GetTelesalesUserSettingsUseCase,
    GetTelesalesTaskStatisticsUseCase,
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
  ],
})
export class TelesalesModule {}
