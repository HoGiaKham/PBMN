import { Controller, Get, Param, ParseIntPipe } from "@nestjs/common";
import { PermissionsService } from "./permissions.service";

@Controller()
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) { }

  // GET /permissions
  @Get('permissions')
  getAll() {
    return this.permissionsService.getAll();
  }

  // GET /roles/:id/permissions
  @Get('roles/:id/permissions')
  getByRole(@Param('id', ParseIntPipe) id: number) {
    return this.permissionsService.getByRole(id);
  }
}
