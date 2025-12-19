import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { DbUtilsService } from "src/common/services/db-utils.service";
import { Role } from "../../domain/entities/role.entity";

/**
 * Use case: Xóa role
 */
@Injectable()
export class DeleteRoleUseCase {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    private readonly dbUtilsService: DbUtilsService,
  ) {}

  async execute(id: string): Promise<boolean> {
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

    if (!result?.affected) {
      throw new NotFoundException(`Role with id ${id} not found`);
    }

    return true;
  }
}
