import { Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { User } from "src/domains/users/domain/entities/user.entity";
import { TelesalesRoundRobinStateEntity } from "../../domain/entities/telesales-round-robin-state.entity";
import { TelesalesRoundRobinUserAssignmentEntity } from "../../domain/entities/telesales-round-robin-user-assignment.entity";
import { FindNextUserForRoundRobinDto } from "../dto/find-next-user-for-round-robin.dto";

@Injectable()
export class FindNextUserForRoundRobinUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) { }

  /**
   * Execute use case: Lấy user theo LRA (Least Recently Assigned) với database lock để đảm bảo đồng bộ
   * Thuật toán: Chọn user có thời gian nhận task lâu nhất (hoặc chưa từng nhận task)
   * - User chưa từng nhận task (không có record) sẽ được ưu tiên
   * - Nếu tất cả đều đã nhận task, chọn user có lastAssignedAt lâu nhất
   */
  async execute(dto: FindNextUserForRoundRobinDto): Promise<User | null> {
    const { userIds } = dto;

    if (!userIds || userIds.length === 0) {
      return null;
    }

    // Sử dụng transaction với lock để đảm bảo atomicity
    return this.dataSource.transaction(async (manager) => {
      // 1. Insert key nếu chưa có, sau đó lock row để đảm bảo chỉ 1 instance xử lý tại 1 thời điểm
      // Lock sẽ được giữ cho đến khi transaction commit/rollback
      await manager.query(
        `
        INSERT INTO telesales_round_robin_state (key)
        VALUES ($1)
        ON CONFLICT (key) DO NOTHING
        `,
        [dto.key],
      );

      // Lock row sau khi đảm bảo nó tồn tại
      await manager
        .createQueryBuilder(TelesalesRoundRobinStateEntity, "state")
        .setLock("pessimistic_write")
        .where("state.key = :key", { key: dto.key })
        .getOne();

      // 2. Lấy danh sách user assignments cho key và userIds
      // Order by lastAssignedAt ASC NULLS FIRST để ưu tiên user có thời gian nhận task lâu nhất
      const existingStates = await manager
        .createQueryBuilder(TelesalesRoundRobinUserAssignmentEntity, "assignment")
        .where("assignment.key = :key", { key: dto.key })
        .andWhere("assignment.userId IN (:...userIds)", { userIds })
        .orderBy("assignment.lastAssignedAt", "ASC", "NULLS FIRST")
        .getMany();

      // 3. Tìm user chưa từng nhận task (không có trong existingStates)
      const existingUserIds = new Set(existingStates.map((s) => s.userId));

      // Tìm user đầu tiên trong userIds không thuộc existingStates (chưa từng nhận task)
      const selectedUserId =
        userIds.find((userId) => !existingUserIds.has(userId)) ||
        (existingStates.length > 0
          ? existingStates[0].userId
          : userIds[0]);

      if (!selectedUserId) {
        return null;
      }

      // 4. Lấy thông tin user được chọn
      const selectedUser = await manager.getRepository(User).findOne({
        where: { id: selectedUserId },
      });

      if (!selectedUser) {
        return null;
      }

      // 5. Insert hoặc update record cho user được chọn bằng ON CONFLICT
      // Sử dụng database function now() để đảm bảo thời gian nhất quán
      await manager.query(
        `
        INSERT INTO telesales_round_robin_user_assignment (key, user_id, last_assigned_at)
        VALUES ($1, $2, now())
        ON CONFLICT (key, user_id)
        DO UPDATE SET last_assigned_at = now()
        `,
        [dto.key, selectedUserId],
      );

      return selectedUser;
    });
  }
}

