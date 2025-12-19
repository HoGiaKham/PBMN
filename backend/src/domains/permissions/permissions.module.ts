import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Permission } from "./domain/entities/permission.entity";
import { Role } from "../roles/domain/entities/role.entity";
import { PermissionsController } from "./interface/controllers/permissions.controller";
import { GetAllPermissionsUseCase } from "./application/use-cases/get-all-permissions.usecase";
import { GetPermissionsByRoleUseCase } from "./application/use-cases/get-permissions-by-role.usecase";

@Module({
  imports: [TypeOrmModule.forFeature([Permission, Role])],
  controllers: [PermissionsController],
  providers: [GetAllPermissionsUseCase, GetPermissionsByRoleUseCase],
  exports: [GetAllPermissionsUseCase, GetPermissionsByRoleUseCase],
})
export class PermissionsModule {}
