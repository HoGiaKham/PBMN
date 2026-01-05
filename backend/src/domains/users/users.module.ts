import { Module } from "@nestjs/common";
import { UsersController } from "./interface/controllers/users.controller";
import { CommonModule } from "src/common/common.module";
import { TypeOrmModule } from "@nestjs/typeorm";
import { User } from "./domain/entities/user.entity";
import { RolesModule } from "../roles/roles.module";
import { Role } from "../roles/domain/entities/role.entity";
import { UserRepository } from "./domain/repositories/user.repository";
import { UserRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesRoundRobinStateEntity } from "../telesales/domain/entities/telesales-round-robin-state.entity";
import { UserGroupMemberEntity } from "../user-groups/domain/entities/user-group-member.entity";
import { FindUsersByPermissionUseCase } from "./application/use-cases/find-users-by-permission.usecase";
import { FindUsersUseCase } from "./application/use-cases/find-users.usecase";
import { FindAllUsersUseCase } from "./application/use-cases/find-all-users.usecase";
import { FindUserByIdUseCase } from "./application/use-cases/find-user-by-id.usecase";
import { FindUserByUsernameUseCase } from "./application/use-cases/find-user-by-username.usecase";
import { CreateUserUseCase } from "./application/use-cases/create-user.usecase";
import { UpdateUserUseCase } from "./application/use-cases/update-user.usecase";
import { DeleteUserUseCase } from "./application/use-cases/delete-user.usecase";
import { ValidatePasswordUseCase } from "./application/use-cases/validate-password.usecase";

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
    {
      provide: UserRepositoryToken,
      useClass: UserRepository,
    },
    FindUsersByPermissionUseCase,
    FindUsersUseCase,
    FindAllUsersUseCase,
    FindUserByIdUseCase,
    FindUserByUsernameUseCase,
    CreateUserUseCase,
    UpdateUserUseCase,
    DeleteUserUseCase,
    ValidatePasswordUseCase,
  ],
  exports: [
    UserRepositoryToken,
    FindUsersByPermissionUseCase,
    FindUsersUseCase,
    FindAllUsersUseCase,
    FindUserByIdUseCase,
    FindUserByUsernameUseCase,
    CreateUserUseCase,
    UpdateUserUseCase,
    DeleteUserUseCase,
    ValidatePasswordUseCase,
  ],
})
export class UsersModule {}
