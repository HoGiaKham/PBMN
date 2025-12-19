import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Permission } from "../../domain/entities/permission.entity";
import { Role } from "src/domains/roles/domain/entities/role.entity";

/**
 * Use case: Lấy permissions theo role
 */
@Injectable()
export class GetPermissionsByRoleUseCase {
  constructor(
    @InjectRepository(Permission)
    private readonly permissionRepo: Repository<Permission>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
  ) {}

  async execute(roleId: string): Promise<Permission[]> {
    const role = await this.roleRepo.findOne({
      where: { id: roleId },
      relations: ["permissions"],
    });
    if (!role) throw new NotFoundException("Role not found");

    return role.permissions;
  }
}
