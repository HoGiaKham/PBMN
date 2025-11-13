import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DbUtilsService } from "src/common/services/db-utils.service";
import { Repository } from "typeorm";
import { Permission } from "../permissions/entities/permission.entity";
import { CreateRoleDto } from "./dto/create-role.dto";
import { RolePermissionChangeDto } from "./dto/update-role-permissions.dto";
import { UpdateRoleDto } from "./dto/update-role.dto";
import { Role } from "./entities/role.entity";

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role) private readonly roleRepo: Repository<Role>,
    @InjectRepository(Permission)
    private readonly permissionRepo: Repository<Permission>,
    private readonly dbUtilsService: DbUtilsService,
  ) {}

  // Lấy tất cả roles, có thể filter theo name (optional), không phân trang
  async findAll(): Promise<Role[]> {
    return this.dbUtilsService.executeSafely(async () => {
      const qb = this.roleRepo
        .createQueryBuilder("role")
        .leftJoinAndSelect("role.permissions", "permission");

      return qb.getMany();
    });
  }

  // Tạo role mới
  async create(dto: CreateRoleDto): Promise<Role> {
    return this.dbUtilsService.executeSafely(async () => {
      const permissions = dto.permissionIds?.length
        ? await this.permissionRepo.find({
            where: dto.permissionIds.map((id) => ({ id })),
          })
        : [];
      const role = this.roleRepo.create({
        name: dto.name,
        permissions,
      });
      return this.roleRepo.save(role);
    });
  }

  // Cập nhật role
  async update(id: string, dto: UpdateRoleDto): Promise<Role | null> {
    const role = await this.dbUtilsService.executeSafely(() =>
      this.roleRepo.findOne({
        where: { id },
        relations: ["permissions"],
      }),
    );

    if (!role) return null;

    return this.dbUtilsService.executeSafely(async () => {
      if (dto.name) role.name = dto.name;
      if (dto.description) role.description = dto.description;

      return this.roleRepo.save(role);
    });
  }

  // Xoá role
  async delete(id: string): Promise<boolean> {
    const userCount = await this.dbUtilsService.executeSafely(() =>
      this.roleRepo
        .createQueryBuilder("role")
        .innerJoin("role.users", "user")
        .where("role.id = :id", { id })
        .getCount(),
    );

    if (userCount > 0) {
      throw new BadRequestException(
        "Cannot delete role because it is assigned to users.",
      );
    }

    const result = await this.dbUtilsService.executeSafely(() =>
      this.roleRepo.delete(id),
    );
    return !!result?.affected;
  }

  // Chỉnh sửa quyền cho role
  async updateMultipleRolePermissions(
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
