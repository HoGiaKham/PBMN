import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Role } from "../../domain/entities/role.entity";
import { Permission } from "src/domains/permissions/domain/entities/permission.entity";
import { RolePermissionChangeDto } from "../dto/update-role-permissions.dto";

/**
 * Use case: Chỉnh sửa quyền cho role
 */
@Injectable()
export class UpdateMultipleRolePermissionsUseCase {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(Permission)
    private readonly permissionRepo: Repository<Permission>,
  ) {}

  async execute(
    changes: RolePermissionChangeDto[],
  ): Promise<{ updated: number }> {
    if (!changes.length) return { updated: 0 };

    const changesByRole = new Map<string, RolePermissionChangeDto[]>();

    for (const change of changes) {
      if (!changesByRole.has(change.roleId)) {
        changesByRole.set(change.roleId, []);
      }
      changesByRole.get(change.roleId)!.push(change);
    }

    let updatedCount = 0;

    for (const [roleId, roleChanges] of changesByRole.entries()) {
      const role = await this.roleRepo.findOne({
        where: { id: roleId },
        relations: ["permissions"],
      });

      if (!role) continue;

      const permissionMap = new Map(role.permissions.map((p) => [p.id, p]));

      for (const change of roleChanges) {
        if (change.type === "add") {
          if (!permissionMap.has(change.permissionId)) {
            const permission = await this.permissionRepo.findOne({
              where: { id: change.permissionId },
            });
            if (permission) permissionMap.set(permission.id, permission);
          }
        } else if (change.type === "remove") {
          permissionMap.delete(change.permissionId);
        }
      }

      role.permissions = Array.from(permissionMap.values());
      await this.roleRepo.save(role);
      updatedCount++;
    }

    return { updated: updatedCount };
  }
}
