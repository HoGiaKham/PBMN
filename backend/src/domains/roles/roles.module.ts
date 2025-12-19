import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { CommonModule } from "src/common/common.module";
import { Permission } from "../permissions/domain/entities/permission.entity";
import { Role } from "./domain/entities/role.entity";
import { RolesController } from "./interface/controllers/roles.controller";
import { GetAllRolesUseCase } from "./application/use-cases/get-all-roles.usecase";
import { CreateRoleUseCase } from "./application/use-cases/create-role.usecase";
import { UpdateRoleUseCase } from "./application/use-cases/update-role.usecase";
import { DeleteRoleUseCase } from "./application/use-cases/delete-role.usecase";
import { UpdateMultipleRolePermissionsUseCase } from "./application/use-cases/update-multiple-role-permissions.usecase";

@Module({
  imports: [TypeOrmModule.forFeature([Role, Permission]), CommonModule],
  controllers: [RolesController],
  providers: [
    GetAllRolesUseCase,
    CreateRoleUseCase,
    UpdateRoleUseCase,
    DeleteRoleUseCase,
    UpdateMultipleRolePermissionsUseCase,
  ],
  exports: [
    GetAllRolesUseCase,
    CreateRoleUseCase,
    UpdateRoleUseCase,
    DeleteRoleUseCase,
    UpdateMultipleRolePermissionsUseCase,
  ],
})
export class RolesModule {}
