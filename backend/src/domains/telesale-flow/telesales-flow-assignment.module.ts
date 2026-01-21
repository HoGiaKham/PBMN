import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { TelesalesFlowAssignmentController } from "./interface/controllers/telesales-flow-assignment.controller";
import { TelesalesFlowAssignmentEntity } from "./domain/entities/telesales-flow-assignment.entity";
import { TelesalesFlowAssignmentChannelEntity } from "./domain/entities/telesales-flow-assignment-channel.entity";
import { TelesalesFlowAssignmentGroupEntity } from "./domain/entities/telesales-flow-assignment-group.entity";
import { TelesalesFlowAssignmentUserEntity } from "./domain/entities/telesales-flow-assignment-user.entity";
import { TelesalesFlowAssignmentUserPermissionEntity } from "./domain/entities/telesales-flow-assignment-user-permission.entity";
import { TelesalesFlowAssignmentProductEntity } from "./domain/entities/telesales-flow-assignment-product.entity";
import { Channel } from "../channels/domain/entities/channel.entity";
import { UserGroupEntity } from "../user-groups/domain/entities/user-group.entity";
import { UserGroupMemberEntity } from "../user-groups/domain/entities/user-group-member.entity";
import { User } from "../users/domain/entities/user.entity";
import { ProductEntity } from "../products/domain/entities/product.entity";
import { TelesalesFlowAssignmentRepository } from "./domain/repositories/telesales-flow-assignment.repository";
import { TelesalesFlowAssignmentRepositoryToken } from "src/shared/tokens/di.tokens";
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

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TelesalesFlowAssignmentEntity,
      TelesalesFlowAssignmentChannelEntity,
      TelesalesFlowAssignmentGroupEntity,
      TelesalesFlowAssignmentUserEntity,
      TelesalesFlowAssignmentUserPermissionEntity,
      TelesalesFlowAssignmentProductEntity,
      Channel,
      UserGroupEntity,
      UserGroupMemberEntity,
      User,
      ProductEntity,
      AccountChannel,
      Account,
    ]),
    TelesalesFlowDataModule,
    UsersModule,
  ],
  controllers: [TelesalesFlowAssignmentController],
  providers: [
    {
      provide: TelesalesFlowAssignmentRepositoryToken,
      useClass: TelesalesFlowAssignmentRepository,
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
  ],
  exports: [
    TelesalesFlowAssignmentRepositoryToken,
    FindFlowByChannelIdUseCase,
    FindTelesalesFlowAssignmentUseCase,
  ],
})
export class TelesalesFlowAssignmentModule {}
