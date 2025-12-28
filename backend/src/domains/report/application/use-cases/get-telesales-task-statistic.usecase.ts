import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { TelesalesTaskEntity } from "src/domains/telesales/domain/entities/telesales-task.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { UserGroupEntity } from "src/domains/user-groups/domain/entities/user-group.entity";
import { TelesalesFlowAssignmentEntity } from "src/domains/telesale-flow/domain/entities/telesales-flow-assignment.entity";
import { formatDateToYMD } from "src/common/helper/date-time.helper";
import {
  TelesalesTaskStatisticRequestDto,
  TelesalesTaskStatisticResponseDto,
} from "../dto/telesales-task-statistic.dto";

@Injectable()
export class GetTelesalesTaskStatisticUseCase {
  constructor(
    @InjectRepository(TelesalesTaskEntity)
    private readonly telesalesTaskRepo: Repository<TelesalesTaskEntity>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(UserGroupEntity)
    private readonly userGroupRepo: Repository<UserGroupEntity>,
    @InjectRepository(TelesalesFlowAssignmentEntity)
    private readonly flowRepo: Repository<TelesalesFlowAssignmentEntity>,
  ) {}

  async execute(
    payload: TelesalesTaskStatisticRequestDto,
  ): Promise<TelesalesTaskStatisticResponseDto> {
    const start = new Date(payload.fromDate);
    const end = new Date(payload.toDate);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new BadRequestException("fromDate/toDate không hợp lệ");
    }

    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    if (start > end) {
      throw new BadRequestException("fromDate phải nhỏ hơn hoặc bằng toDate");
    }

    // Build query để lấy thống kê task theo groupUserId, flowId, và assignedUserId
    const qb = this.telesalesTaskRepo
      .createQueryBuilder("task")
      .select("task.groupUserId", "groupId")
      .addSelect("task.flowId", "flowId")
      .addSelect("task.assignedUserId", "userId")
      .addSelect("COUNT(task.id)", "taskCount")
      .where("task.createdAt >= :start", { start })
      .andWhere("task.createdAt <= :end", { end })
      .andWhere("task.groupUserId IS NOT NULL")
      .andWhere("task.assignedUserId IS NOT NULL")
      .groupBy("task.groupUserId")
      .addGroupBy("task.flowId")
      .addGroupBy("task.assignedUserId");

    // Filter theo groupId nếu có
    if (payload.groupId) {
      qb.andWhere("task.groupUserId = :groupId", { groupId: payload.groupId });
    }

    // Filter theo flowId nếu có
    if (payload.flowId) {
      qb.andWhere("task.flowId = :flowId", { flowId: payload.flowId });
    }

    const results = await qb.getRawMany<{
      groupId: string;
      flowId: string | null;
      userId: string;
      taskCount: string;
    }>();

    if (results.length === 0) {
      return {
        range: {
          fromDate: formatDateToYMD(start),
          toDate: formatDateToYMD(end),
        },
        groups: [],
      };
    }

    // Lấy tất cả unique IDs
    const groupIds = Array.from(new Set(results.map((r) => r.groupId))).filter(
      (id): id is string => id !== null,
    );
    const flowIds = Array.from(
      new Set(
        results.map((r) => r.flowId).filter((id): id is string => id !== null),
      ),
    );
    const userIds = Array.from(new Set(results.map((r) => r.userId))).filter(
      (id): id is string => id !== null,
    );

    // Lấy thông tin groups, flows, và users
    const [groupEntities, flowEntities, userEntities] = await Promise.all([
      groupIds.length > 0
        ? this.userGroupRepo.find({
            where: { id: In(groupIds) },
            select: ["id", "name"],
          })
        : Promise.resolve([]),
      flowIds.length > 0
        ? this.flowRepo.find({
            where: { id: In(flowIds) },
            select: ["id", "name"],
          })
        : Promise.resolve([]),
      userIds.length > 0
        ? this.userRepo.find({
            where: { id: In(userIds) },
            select: ["id", "fullName"],
          })
        : Promise.resolve([]),
    ]);

    // Tạo maps để lookup nhanh
    const groupMap = new Map<string, string>(
      groupEntities.map((g) => [g.id, g.name] as [string, string]),
    );
    const flowMap = new Map<string, string>(
      flowEntities.map((f) => [f.id, f.name] as [string, string]),
    );
    const userMap = new Map<string, string>(
      userEntities.map(
        (u) => [u.id, u.fullName || `User ${u.id}`] as [string, string],
      ),
    );

    // Group results theo groupId
    const groupStatsMap = new Map<
      string,
      {
        groupId: string;
        groupName: string;
        totalTasks: number;
        flows: Map<
          string,
          {
            flowId: string;
            flowName: string;
            totalTasks: number;
            users: Map<
              string,
              { userId: string; fullName: string; taskCount: number }
            >;
          }
        >;
      }
    >();

    results.forEach((row) => {
      const groupId = row.groupId;
      const flowId = row.flowId || "no-flow";
      const userId = row.userId;
      const taskCount = parseInt(row.taskCount || "0", 10);

      if (!groupId) return;

      // Initialize group nếu chưa có
      if (!groupStatsMap.has(groupId)) {
        const groupName = groupMap.get(groupId);
        groupStatsMap.set(groupId, {
          groupId,
          groupName: groupName || `Group ${groupId}`,
          totalTasks: 0,
          flows: new Map(),
        });
      }

      const groupStats = groupStatsMap.get(groupId)!;

      // Initialize flow nếu chưa có
      if (!groupStats.flows.has(flowId)) {
        const flowNameValue =
          flowId === "no-flow"
            ? "Không có flow"
            : flowMap.get(flowId) || `Flow ${flowId}`;
        groupStats.flows.set(flowId, {
          flowId: flowId === "no-flow" ? "" : flowId,
          flowName: flowNameValue,
          totalTasks: 0,
          users: new Map(),
        });
      }

      const flowStats = groupStats.flows.get(flowId)!;

      // Initialize user nếu chưa có
      if (!flowStats.users.has(userId)) {
        const userFullName = userMap.get(userId);
        flowStats.users.set(userId, {
          userId,
          fullName: userFullName || `User ${userId}`,
          taskCount: 0,
        });
      }

      const userStats = flowStats.users.get(userId)!;
      userStats.taskCount += taskCount;
      flowStats.totalTasks += taskCount;
      groupStats.totalTasks += taskCount;
    });

    // Convert maps to arrays và tính percentage
    const groups: TelesalesTaskStatisticResponseDto["groups"] = Array.from(
      groupStatsMap.values(),
    ).map((groupStats) => {
      const flows = Array.from(groupStats.flows.values()).map((flowStats) => {
        const users = Array.from(flowStats.users.values())
          .map((userStats) => {
            const percentage =
              flowStats.totalTasks > 0
                ? (userStats.taskCount / flowStats.totalTasks) * 100
                : 0;
            return {
              userId: userStats.userId,
              fullName: userStats.fullName,
              taskCount: userStats.taskCount,
              percentage: Number(percentage.toFixed(2)),
            };
          })
          .sort((a, b) => b.taskCount - a.taskCount);

        return {
          flowId: flowStats.flowId,
          flowName: flowStats.flowName,
          totalTasks: flowStats.totalTasks,
          users,
        };
      });

      // Sort flows by totalTasks descending
      flows.sort((a, b) => b.totalTasks - a.totalTasks);

      return {
        groupId: groupStats.groupId,
        groupName: groupStats.groupName,
        totalTasks: groupStats.totalTasks,
        flows,
      };
    });

    // Sort groups by totalTasks descending
    groups.sort((a, b) => b.totalTasks - a.totalTasks);

    return {
      range: {
        fromDate: formatDateToYMD(start),
        toDate: formatDateToYMD(end),
      },
      groups,
    };
  }
}
