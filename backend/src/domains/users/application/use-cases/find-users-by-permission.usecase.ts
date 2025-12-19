import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { User } from "../../domain/entities/user.entity";

@Injectable()
export class FindUsersByPermissionUseCase {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  /**
   * Tìm tất cả users có permission cụ thể
   * @param permission - Permission action name
   * @returns Danh sách users có permission đó
   */
  async execute(permission: string): Promise<User[]> {
    return this.userRepository
      .createQueryBuilder("user")
      .innerJoin("user.roles", "role")
      .innerJoin("role.permissions", "permission")
      .where("user.isActive = :isActive", { isActive: true })
      .andWhere("user.deletedAt IS NULL")
      .andWhere("permission.action = :permission", { permission })
      .getMany();
  }
}

