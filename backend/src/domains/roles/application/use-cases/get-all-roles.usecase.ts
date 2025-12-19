import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { DbUtilsService } from "src/common/services/db-utils.service";
import { Role } from "../../domain/entities/role.entity";

/**
 * Use case: Lấy tất cả roles, có thể filter theo name (optional), không phân trang
 */
@Injectable()
export class GetAllRolesUseCase {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    private readonly dbUtilsService: DbUtilsService,
  ) {}

  async execute(): Promise<Role[]> {
    return this.dbUtilsService.executeSafely(async () => {
      const qb = this.roleRepo
        .createQueryBuilder("role")
        .leftJoinAndSelect("role.permissions", "permission");

      return qb.getMany();
    });
  }
}
