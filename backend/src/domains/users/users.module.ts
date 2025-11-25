import { Module } from "@nestjs/common";
import { UsersService } from "./users.service";
import { UsersController } from "./users.controller";
import { CommonModule } from "src/common/common.module";
import { TypeOrmModule } from "@nestjs/typeorm";
import { User } from "./entities/user.entity";
import { RolesModule } from "../roles/roles.module";
import { Role } from "../roles/entities/role.entity";
import { UserRepository } from "./repositories/user.repository";
import { UserRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesRoundRobinStateEntity } from "../telesales/domain/entities/telesales-round-robin-state.entity";
import { UserGroupMemberEntity } from "../user-groups/entities/user-group-member.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Role,
      TelesalesRoundRobinStateEntity,
      UserGroupMemberEntity,
    ]),
    CommonModule,
    RolesModule,
  ],
  controllers: [UsersController],
  providers: [
    UsersService,
    {
      provide: UserRepositoryToken,
      useClass: UserRepository,
    },
  ],
  exports: [UsersService, UserRepositoryToken],
})
export class UsersModule {}
