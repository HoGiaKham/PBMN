import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { DbUtilsService } from "src/common/services/db-utils.service";
import { Role } from "../../domain/entities/role.entity";
import { UpdateRoleDto } from "../dto/update-role.dto";

/**
 * Use case: Cập nhật role
 */
@Injectable()
export class UpdateRoleUseCase {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    private readonly dbUtilsService: DbUtilsService,
  ) {}

  async execute(id: string, dto: UpdateRoleDto): Promise<Role> {
    const role = await this.dbUtilsService.executeSafely(() =>
      this.roleRepo.findOne({
        where: { id },
        relations: ["permissions"],
      }),
    );

    if (!role) {
      throw new NotFoundException(`Role with id ${id} not found`);
    }

    return this.dbUtilsService.executeSafely(async () => {
      if (dto.name) role.name = dto.name;
      if (dto.description) role.description = dto.description;

      return this.roleRepo.save(role);
    });
  }
}
