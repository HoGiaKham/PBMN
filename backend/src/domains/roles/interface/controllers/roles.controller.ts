import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CreateRoleDto } from "../../application/dto/create-role.dto";
import { UpdateRolePermissionsDto } from "../../application/dto/update-role-permissions.dto";
import { UpdateRoleDto } from "../../application/dto/update-role.dto";
import { Role } from "../../domain/entities/role.entity";
import { GetAllRolesUseCase } from "../../application/use-cases/get-all-roles.usecase";
import { CreateRoleUseCase } from "../../application/use-cases/create-role.usecase";
import { UpdateRoleUseCase } from "../../application/use-cases/update-role.usecase";
import { DeleteRoleUseCase } from "../../application/use-cases/delete-role.usecase";
import { UpdateMultipleRolePermissionsUseCase } from "../../application/use-cases/update-multiple-role-permissions.usecase";

@UseGuards(JwtAuthGuard)
@Controller("roles")
export class RolesController {
  constructor(
    private readonly getAllRolesUseCase: GetAllRolesUseCase,
    private readonly createRoleUseCase: CreateRoleUseCase,
    private readonly updateRoleUseCase: UpdateRoleUseCase,
    private readonly deleteRoleUseCase: DeleteRoleUseCase,
    private readonly updateMultipleRolePermissionsUseCase: UpdateMultipleRolePermissionsUseCase,
  ) {}

  @Post()
  async create(@Body() dto: CreateRoleDto): Promise<Role> {
    return this.createRoleUseCase.execute(dto);
  }

  @Get()
  async findAll(): Promise<Role[]> {
    return this.getAllRolesUseCase.execute();
  }

  @Put(":id")
  async update(
    @Param("id") id: string,
    @Body() dto: UpdateRoleDto,
  ): Promise<Role> {
    return this.updateRoleUseCase.execute(id, dto);
  }

  @Delete(":id")
  async delete(@Param("id") id: string): Promise<{ success: boolean }> {
    try {
      await this.deleteRoleUseCase.execute(id);
      return { success: true };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new NotFoundException("Role not found or already deleted");
      }
      throw error;
    }
  }

  @Post("update-permissions")
  async updateMultiplePermissions(
    @Body() dto: UpdateRolePermissionsDto,
  ): Promise<{ updated: number }> {
    return this.updateMultipleRolePermissionsUseCase.execute(dto.changes);
  }
}
