import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { DbUtilsService } from "src/common/services/db-utils.service";
import { Role } from "../../domain/entities/role.entity";
import { Permission } from "src/domains/permissions/domain/entities/permission.entity";
import { CreateRoleDto } from "../dto/create-role.dto";

/**
 * Use case: Tạo role mới
 */
@Injectable()
export class CreateRoleUseCase {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(Permission)
    private readonly permissionRepo: Repository<Permission>,
    private readonly dbUtilsService: DbUtilsService,
  ) {}

  async execute(dto: CreateRoleDto): Promise<Role> {
    return this.dbUtilsService.executeSafely(async () => {
      const permissions = dto.permissionIds?.length
        ? await this.permissionRepo.find({
            where: dto.permissionIds.map((id) => ({ id })),
          })
        : [];
      const role = this.roleRepo.create({
        name: dto.name,
        description: dto.description,
        permissions,
      });
      return this.roleRepo.save(role);
    });
  }
}
