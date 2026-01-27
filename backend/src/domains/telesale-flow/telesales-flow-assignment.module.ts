import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { TelesalesFlowAssignmentController } from "./interface/controllers/telesales-flow-assignment.controller";
import { EmployeeFlowCommissionController } from "./interface/controllers/employee-flow-commission.controller";
import { TelesalesFlowAssignmentEntity } from "./domain/entities/telesales-flow-assignment.entity";
import { TelesalesFlowAssignmentChannelEntity } from "./domain/entities/telesales-flow-assignment-channel.entity";
import { TelesalesFlowAssignmentGroupEntity } from "./domain/entities/telesales-flow-assignment-group.entity";
import { TelesalesFlowAssignmentUserEntity } from "./domain/entities/telesales-flow-assignment-user.entity";
import { TelesalesFlowAssignmentUserPermissionEntity } from "./domain/entities/telesales-flow-assignment-user-permission.entity";
import { TelesalesFlowAssignmentProductEntity } from "./domain/entities/telesales-flow-assignment-product.entity";
import { EmployeeFlowCommissionEntity } from "./domain/entities/employee-flow-commission.entity";
import { Channel } from "../channels/domain/entities/channel.entity";
import { UserGroupEntity } from "../user-groups/domain/entities/user-group.entity";
import { UserGroupMemberEntity } from "../user-groups/domain/entities/user-group-member.entity";
import { User } from "../users/domain/entities/user.entity";
import { ProductEntity } from "../products/domain/entities/product.entity";
import { EmployeeEntity } from "../employees/domain/entities/employee.entity";
import { TelesalesFlowAssignmentRepository } from "./domain/repositories/telesales-flow-assignment.repository";
import { EmployeeFlowCommissionRepository } from "./domain/repositories/employee-flow-commission.repository";
import { TelesalesFlowAssignmentRepositoryToken } from "src/shared/tokens/di.tokens";
import { EmployeeFlowCommissionRepositoryToken } from "src/shared/tokens/di.tokens";
import { FindAllTelesalesFlowAssignmentsUseCase } from "./application/use-cases/find-all-telesales-flow-assignments.usecase";
import { FindAllFlowAssignmentsWithGroupsUseCase } from "./application/use-cases/find-all-simple-telesales-flow-assignments.usecase";
import { FindTelesalesFlowAssignmentUseCase } from "./application/use-cases/find-telesales-flow-assignment.usecase";
import { CreateTelesalesFlowAssignmentUseCase } from "./application/use-cases/create-telesales-flow-assignment.usecase";
import { UpdateTelesalesFlowAssignmentUseCase } from "./application/use-cases/update-telesales-flow-assignment.usecase";
import { DeleteTelesalesFlowAssignmentUseCase } from "./application/use-cases/delete-telesales-flow-assignment.usecase";
import { ResolveTelesalesFlowUsersUseCase } from "./application/use-cases/resolve-telesales-flow-users.usecase";
import { FindFlowByChannelIdUseCase } from "./application/use-cases/find-flow-by-channel-id.usecase";
import { GetAssignableChannelsUseCase } from "./application/use-cases/get-assignable-channels.usecase";
import { GetFlowDataSourceUseCase } from "./application/use-cases/get-flow-data-source.usecase";
import { TelesalesFlowDataModule } from "../telesales-flow-data/telesales-flow-data.module";
import { GetLeadAssignmentMatrixUseCase } from "./application/use-cases/get-lead-assignment-matrix.usecase";
import { UpdateFlowUserAssignmentUseCase } from "./application/use-cases/update-flow-user-assignment.usecase";
import { GetChannelsLookupUseCase } from "./application/use-cases/get-channels-lookup.usecase";
import { AccountChannel } from "../channels/domain/entities/account-channel.entity";
import { Account } from "../accounts/domain/entities/account.entity";
import { FindManagedChannelsUseCase } from "./application/use-cases/find-managed-channels.usecase";
import { UpdateChannelFlowAssignmentUseCase } from "./application/use-cases/update-channel-flow-assignment.usecase";
import { UsersModule } from "../users/users.module";
import { FindEmployeeFlowCommissionsUseCase } from "./application/use-cases/employee-commission/find-employee-flow-commissions.usecase";
import { FindEmployeeFlowCommissionByIdUseCase } from "./application/use-cases/employee-commission/find-employee-flow-commission-by-id.usecase";
import { CreateEmployeeFlowCommissionUseCase } from "./application/use-cases/employee-commission/create-employee-flow-commission.usecase";
import { UpdateEmployeeFlowCommissionUseCase } from "./application/use-cases/employee-commission/update-employee-flow-commission.usecase";
import { DeleteEmployeeFlowCommissionUseCase } from "./application/use-cases/employee-commission/delete-employee-flow-commission.usecase";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TelesalesFlowAssignmentEntity,
      TelesalesFlowAssignmentChannelEntity,
      TelesalesFlowAssignmentGroupEntity,
      TelesalesFlowAssignmentUserEntity,
      TelesalesFlowAssignmentUserPermissionEntity,
      TelesalesFlowAssignmentProductEntity,
      EmployeeFlowCommissionEntity,
      Channel,
      UserGroupEntity,
      UserGroupMemberEntity,
      User,
      ProductEntity,
      EmployeeEntity,
      AccountChannel,
      Account,
    ]),
    TelesalesFlowDataModule,
    UsersModule,
  ],
  controllers: [TelesalesFlowAssignmentController, EmployeeFlowCommissionController],
  providers: [
    {
      provide: TelesalesFlowAssignmentRepositoryToken,
      useClass: TelesalesFlowAssignmentRepository,
    },
    {
      provide: EmployeeFlowCommissionRepositoryToken,
      useClass: EmployeeFlowCommissionRepository,
    },
    FindAllTelesalesFlowAssignmentsUseCase,
    FindAllFlowAssignmentsWithGroupsUseCase,
    FindTelesalesFlowAssignmentUseCase,
    CreateTelesalesFlowAssignmentUseCase,
    UpdateTelesalesFlowAssignmentUseCase,
    DeleteTelesalesFlowAssignmentUseCase,
    ResolveTelesalesFlowUsersUseCase,
    FindFlowByChannelIdUseCase,
    GetAssignableChannelsUseCase,
    GetFlowDataSourceUseCase,
    GetLeadAssignmentMatrixUseCase,
    UpdateFlowUserAssignmentUseCase,
    GetChannelsLookupUseCase,
    FindManagedChannelsUseCase,
    UpdateChannelFlowAssignmentUseCase,
    FindEmployeeFlowCommissionsUseCase,
    FindEmployeeFlowCommissionByIdUseCase,
    CreateEmployeeFlowCommissionUseCase,
    UpdateEmployeeFlowCommissionUseCase,
    DeleteEmployeeFlowCommissionUseCase,
  ],
  exports: [
    TelesalesFlowAssignmentRepositoryToken,
    FindFlowByChannelIdUseCase,
    FindTelesalesFlowAssignmentUseCase,
  ],
})
export class TelesalesFlowAssignmentModule {}
