import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import {
  UserGroupLogRepositoryToken,
  UserGroupMemberRepositoryToken,
  UserGroupPermissionRepositoryToken,
  UserGroupRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { User } from "../users/domain/entities/user.entity";
import { AddMemberToGroupUseCase } from "./application/use-cases/add-member-to-group.usecase";
import { CreateUserGroupUseCase } from "./application/use-cases/create-user-group.usecase";
import { DeleteUserGroupUseCase } from "./application/use-cases/delete-user-group.usecase";
import { FindUserGroupByIdUseCase } from "./application/use-cases/find-user-group-by-id.usecase";
import { FindUserGroupsUseCase } from "./application/use-cases/find-user-groups.usecase";
import { GetGroupLogsUseCase } from "./application/use-cases/get-group-logs.usecase";
import { GetGroupMembersUseCase } from "./application/use-cases/get-group-members.usecase";
import { GetGroupPermissionsUseCase } from "./application/use-cases/get-group-permissions.usecase";
import { GetUserGroupPermissionUseCase } from "./application/use-cases/get-user-group-permission.usecase";
import { RemoveMemberFromGroupUseCase } from "./application/use-cases/remove-member-from-group.usecase";
import { UpdateMemberAssignmentUseCase } from "./application/use-cases/update-member-assignment.usecase";
import { UpdateMemberRoleUseCase } from "./application/use-cases/update-member-role.usecase";
import { UpdateUserGroupPermissionUseCase } from "./application/use-cases/update-user-group-permission.usecase";
import { UpdateUserGroupUseCase } from "./application/use-cases/update-user-group.usecase";
import { UserGroupLogEntity } from "./domain/entities/user-group-log.entity";
import { UserGroupMemberEntity } from "./domain/entities/user-group-member.entity";
import { UserGroupPermissionEntity } from "./domain/entities/user-group-permission.entity";
import { UserGroupEntity } from "./domain/entities/user-group.entity";
import { UserGroupLogRepository } from "./domain/repositories/user-group-log.repository";
import { UserGroupMemberRepository } from "./domain/repositories/user-group-member.repository";
import { UserGroupPermissionRepository } from "./domain/repositories/user-group-permission.repository";
import { UserGroupRepository } from "./domain/repositories/user-group.repository";
import { UserGroupsController } from "./interface/controllers/user-groups.controller";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserGroupEntity,
      UserGroupMemberEntity,
      UserGroupPermissionEntity,
      UserGroupLogEntity,
      User,
    ]),
  ],
  controllers: [UserGroupsController],
  providers: [
    {
      provide: UserGroupRepositoryToken,
      useClass: UserGroupRepository,
    },
    {
      provide: UserGroupMemberRepositoryToken,
      useClass: UserGroupMemberRepository,
    },
    {
      provide: UserGroupPermissionRepositoryToken,
      useClass: UserGroupPermissionRepository,
    },
    {
      provide: UserGroupLogRepositoryToken,
      useClass: UserGroupLogRepository,
    },
    FindUserGroupsUseCase,
    FindUserGroupByIdUseCase,
    CreateUserGroupUseCase,
    UpdateUserGroupUseCase,
    DeleteUserGroupUseCase,
    AddMemberToGroupUseCase,
    RemoveMemberFromGroupUseCase,
    UpdateMemberRoleUseCase,
    UpdateMemberAssignmentUseCase,
    GetGroupMembersUseCase,
    UpdateUserGroupPermissionUseCase,
    GetUserGroupPermissionUseCase,
    GetGroupPermissionsUseCase,
    GetGroupLogsUseCase,
  ],
  exports: [
    UserGroupRepositoryToken,
    FindUserGroupsUseCase,
    FindUserGroupByIdUseCase,
    CreateUserGroupUseCase,
    UpdateUserGroupUseCase,
    DeleteUserGroupUseCase,
    AddMemberToGroupUseCase,
    RemoveMemberFromGroupUseCase,
    UpdateMemberRoleUseCase,
    UpdateMemberAssignmentUseCase,
    GetGroupMembersUseCase,
    UpdateUserGroupPermissionUseCase,
    GetUserGroupPermissionUseCase,
    GetGroupPermissionsUseCase,
    GetGroupLogsUseCase,
  ],
})
export class UserGroupsModule {}
