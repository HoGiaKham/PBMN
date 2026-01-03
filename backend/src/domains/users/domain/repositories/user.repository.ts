import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { User } from "../entities/user.entity";
import { IUserRepository } from "./user.repository.interface";

@Injectable()
export class UserRepository implements IUserRepository {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  /**
   * Lấy tất cả users active
   */
  async findActiveUsers(filter?: { roleIds?: string[] }): Promise<User[]> {
    const queryBuilder = this.userRepository
      .createQueryBuilder("user")
      .where("user.isActive = :isActive", { isActive: true })
      .andWhere("user.deletedAt IS NULL");

    if (filter?.roleIds && filter.roleIds.length > 0) {
      queryBuilder
        .innerJoin("user.roles", "role")
        .andWhere("role.id IN (:...roleIds)", { roleIds: filter.roleIds });
    }

    return queryBuilder.getMany();
  }

  async findById(id: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id },
      relations: ["roles"],
      withDeleted: false,
    });
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { username },
      withDeleted: false,
    });
  }

  /**
   * Kiểm tra user có permission cụ thể không
   * @param userId - ID của user
   * @param permission - Permission action cần kiểm tra
   * @returns true nếu user có permission, false nếu không
   */
  async hasPermission(userId: string, permission: string): Promise<boolean> {
    const count = await this.userRepository
      .createQueryBuilder("user")
      .innerJoin("user.roles", "role")
      .innerJoin("role.permissions", "permission")
      .where("user.id = :userId", { userId })
      .andWhere("permission.action = :permission", { permission })
      .getCount();

    return count > 0;
  }
}
