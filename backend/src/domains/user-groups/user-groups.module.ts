import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { UserGroupsService } from "./user-groups.service";
import { UserGroupsController } from "./user-groups.controller";
import { UserGroupEntity } from "./entities/user-group.entity";
import { UserGroupMemberEntity } from "./entities/user-group-member.entity";
import { UserGroupPermissionEntity } from "./entities/user-group-permission.entity";
import { UserGroupLogEntity } from "./entities/user-group-log.entity";
import { UserGroupRepository } from "./repositories/user-group.repository";
import { UserGroupMemberRepository } from "./repositories/user-group-member.repository";
import { UserGroupPermissionRepository } from "./repositories/user-group-permission.repository";
import { UserGroupLogRepository } from "./repositories/user-group-log.repository";
import {
  UserGroupRepositoryToken,
  UserGroupMemberRepositoryToken,
  UserGroupPermissionRepositoryToken,
  UserGroupLogRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { User } from "../users/entities/user.entity";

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
    UserGroupsService,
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
  ],
  exports: [UserGroupsService],
})
export class UserGroupsModule {}

