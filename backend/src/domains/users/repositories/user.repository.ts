import { Injectable } from "@nestjs/common";
import { InjectRepository, InjectDataSource } from "@nestjs/typeorm";
import { DataSource, Repository } from "typeorm";
import { User } from "../entities/user.entity";
import { IUserRepository } from "./user.repository.interface";
import { TelesalesRoundRobinStateEntity } from "src/domains/telesales/domain/entities/telesales-round-robin-state.entity";

@Injectable()
export class UserRepository implements IUserRepository {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Lấy user theo round robin với database lock để đảm bảo đồng bộ
   */
  async getNextUserForRoundRobin(
    key: string,
    filter?: {
      isActive?: boolean;
      roleIds?: string[];
      userIds?: string[];
    },
  ): Promise<User | null> {
    // Sử dụng transaction với lock để đảm bảo atomicity
    return this.dataSource.transaction(async (manager) => {
      // 1. Lock và lấy round robin state
      const roundRobinState = await manager
        .createQueryBuilder(TelesalesRoundRobinStateEntity, "state")
        .setLock("pessimistic_write") // Pessimistic write lock để đảm bảo chỉ 1 instance xử lý tại 1 thời điểm
        .where("state.key = :key", { key })
        .getOne();

      // 2. Lấy danh sách users active (có thể filter theo role)
      const queryBuilder = manager
        .createQueryBuilder(User, "user")
        .where("user.isActive = :isActive", {
          isActive: filter?.isActive ?? true,
        })
        .andWhere("user.deletedAt IS NULL");

      // Filter theo role nếu có
      if (filter?.roleIds && filter.roleIds.length > 0) {
        queryBuilder
          .innerJoin("user.roles", "role")
          .andWhere("role.id IN (:...roleIds)", { roleIds: filter.roleIds });
      }

      if (filter?.userIds && filter.userIds.length > 0) {
        queryBuilder.andWhere("user.id IN (:...userIds)", {
          userIds: filter.userIds,
        });
      }

      const users = await queryBuilder.getMany();

      if (users.length === 0) {
        return null;
      }

      // 3. Xác định index tiếp theo
      // Kiểm tra xem lastUserId có còn hợp lệ trong danh sách users hiện tại không
      // (trường hợp user bị remove khỏi flow)
      let nextIndex = 0;
      if (
        roundRobinState &&
        roundRobinState.lastUserId &&
        roundRobinState.lastIndex !== undefined
      ) {
        // Tìm index của lastUserId trong danh sách users hiện tại
        const lastUserIndex = users.findIndex(
          (u) => u.id === roundRobinState.lastUserId,
        );

        if (lastUserIndex >= 0) {
          // Nếu lastUserId vẫn còn trong danh sách, tiếp tục từ index tiếp theo
          nextIndex = (lastUserIndex + 1) % users.length;
        } else {
          // Nếu lastUserId không còn trong danh sách (bị remove khỏi flow), reset về 0
          nextIndex = 0;
        }
      }

      // 4. Lấy user tại index tiếp theo
      const selectedUser = users[nextIndex];

      // 5. Cập nhật round robin state
      if (roundRobinState) {
        roundRobinState.lastUserId = selectedUser.id;
        roundRobinState.lastIndex = nextIndex;
        roundRobinState.lastUpdatedAt = new Date();
        await manager.save(roundRobinState);
      } else {
        // Tạo mới state nếu chưa có
        const newState = manager.create(TelesalesRoundRobinStateEntity, {
          key,
          lastUserId: selectedUser.id,
          lastIndex: nextIndex,
          lastUpdatedAt: new Date(),
        });
        await manager.save(newState);
      }

      return selectedUser;
    });
  }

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
}
