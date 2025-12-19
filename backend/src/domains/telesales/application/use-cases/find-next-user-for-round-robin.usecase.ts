import { Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { User } from "src/domains/users/domain/entities/user.entity";
import { TelesalesRoundRobinStateEntity } from "../../domain/entities/telesales-round-robin-state.entity";
import { FindNextUserForRoundRobinDto } from "../dto/find-next-user-for-round-robin.dto";

@Injectable()
export class FindNextUserForRoundRobinUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Execute use case: Lấy user theo round robin với database lock để đảm bảo đồng bộ
   */
  async execute(dto: FindNextUserForRoundRobinDto): Promise<User | null> {
    // Sử dụng transaction với lock để đảm bảo atomicity
    return this.dataSource.transaction(async (manager) => {
      // 1. Lock và lấy round robin state
      const roundRobinState = await manager
        .createQueryBuilder(TelesalesRoundRobinStateEntity, "state")
        .setLock("pessimistic_write") // Pessimistic write lock để đảm bảo chỉ 1 instance xử lý tại 1 thời điểm
        .where("state.key = :key", { key: dto.key })
        .getOne();

      // 2. Lấy danh sách users active (có thể filter theo role)
      const queryBuilder = manager
        .createQueryBuilder(User, "user")
        .where("user.isActive = :isActive", {
          isActive: dto.isActive ?? true,
        })
        .andWhere("user.deletedAt IS NULL");

      // Filter theo role nếu có
      if (dto.roleIds && dto.roleIds.length > 0) {
        queryBuilder
          .innerJoin("user.roles", "role")
          .andWhere("role.id IN (:...roleIds)", { roleIds: dto.roleIds });
      }

      if (dto.userIds && dto.userIds.length > 0) {
        queryBuilder.andWhere("user.id IN (:...userIds)", {
          userIds: dto.userIds,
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
          key: dto.key,
          lastUserId: selectedUser.id,
          lastIndex: nextIndex,
          lastUpdatedAt: new Date(),
        });
        await manager.save(newState);
      }

      return selectedUser;
    });
  }
}
