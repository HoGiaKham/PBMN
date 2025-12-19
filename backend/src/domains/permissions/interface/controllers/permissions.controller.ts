import { Controller, Get, Param, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { Permission } from "../../domain/entities/permission.entity";
import { GetAllPermissionsUseCase } from "../../application/use-cases/get-all-permissions.usecase";
import { GetPermissionsByRoleUseCase } from "../../application/use-cases/get-permissions-by-role.usecase";

@UseGuards(JwtAuthGuard)
@Controller()
export class PermissionsController {
  constructor(
    private readonly getAllPermissionsUseCase: GetAllPermissionsUseCase,
    private readonly getPermissionsByRoleUseCase: GetPermissionsByRoleUseCase,
  ) {}

  // GET /permissions
  @Get("permissions")
  getAll(): Promise<Permission[]> {
    return this.getAllPermissionsUseCase.execute();
  }

  // GET /roles/:id/permissions
  @Get("roles/:id/permissions")
  getByRole(@Param("id") id: string): Promise<Permission[]> {
    return this.getPermissionsByRoleUseCase.execute(id);
  }
}
