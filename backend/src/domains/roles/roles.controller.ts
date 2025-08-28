import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";
import { CreateRoleDto } from "./dto/create-role.dto";
import { UpdateRolePermissionsDto } from "./dto/update-role-permissions.dto";
import { UpdateRoleDto } from "./dto/update-role.dto";
import { RolesService } from "./roles.service";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";

@UseGuards(JwtAuthGuard)
@Controller("roles")
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Post()
  async create(@Body() dto: CreateRoleDto) {
    return this.rolesService.create(dto);
  }

  @Get()
  async findAll() {
    return this.rolesService.findAll();
  }

  @Put(":id")
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateRoleDto,
  ) {
    return this.rolesService.update(id, dto);
  }

  @Delete(":id")
  async delete(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<{ success: boolean }> {
    const success = await this.rolesService.delete(id);
    if (!success)
      throw new NotFoundException("Role not found or already deleted");
    return { success };
  }

  @Post("update-permissions")
  async updateMultiplePermissions(
    @Body() dto: UpdateRolePermissionsDto,
  ): Promise<{ updated: number }> {
    return this.rolesService.updateMultipleRolePermissions(dto.changes);
  }
}
