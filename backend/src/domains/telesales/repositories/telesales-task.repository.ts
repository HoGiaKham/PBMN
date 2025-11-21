import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TelesalesTaskEntity } from "../entities/telesales-task.entity";
import { ITelesalesTaskRepository } from "./telesales-task.repository.interface";

@Injectable()
export class TelesalesTaskRepository implements ITelesalesTaskRepository {
  constructor(
    @InjectRepository(TelesalesTaskEntity)
    private readonly repository: Repository<TelesalesTaskEntity>,
  ) {}

  async findAll(params: {
    phone?: string;
    customerName?: string;
    status?: string;
    statusId?: string;
    statusIds?: string[];
    assignedUserId?: string;
    adsUserId?: string;
    sourceType?: string;
    search?: string;
    page?: number;
    limit?: number;
    memberGroupIds?: string[];
    leaderGroupIds?: string[];
    userId?: string;
  }): Promise<{
    data: TelesalesTaskEntity[];
    total: number;
    page: number;
    limit: number;
  }> {
    const {
      phone,
      customerName,
      status,
      statusId,
      statusIds,
      assignedUserId,
      adsUserId,
      sourceType,
      search,
      page = 1,
      limit = 20,
      memberGroupIds,
      leaderGroupIds,
      userId,
    } = params;

    // Helper function để apply các điều kiện filter
    const applyFilters = (
      qb: ReturnType<typeof this.repository.createQueryBuilder>,
    ) => {
      // General search - tìm trong phone, customerName, hoặc metadata
      if (search) {
        qb.andWhere(
          "(task.phone ILIKE :search OR task.customerName ILIKE :search OR task.metadata::text ILIKE :search)",
          { search: `%${search}%` },
        );
      }

      // Search theo số điện thoại
      if (phone) {
        qb.andWhere("task.phone ILIKE :phone", { phone: `%${phone}%` });
      }

      // Search theo tên khách hàng
      if (customerName) {
        qb.andWhere("task.customerName ILIKE :customerName", {
          customerName: `%${customerName}%`,
        });
      }

      // Search theo statusIds (ưu tiên nhất - nhiều status)
      if (statusIds && statusIds.length > 0) {
        qb.andWhere("task.statusId IN (:...statusIds)", {
          statusIds: statusIds,
        });
      }
      // Search theo statusId (ưu tiên hơn status)
      else if (statusId) {
        qb.andWhere("task.statusId = :statusId", { statusId });
      } else if (status) {
        // status luôn là UUID (statusId)
        qb.andWhere("task.statusId = :statusId", {
          statusId: status,
        });
      }

      // Group-based filtering logic
      // Nếu có memberGroupIds hoặc leaderGroupIds, áp dụng logic filter theo group
      const hasGroupFiltering =
        (memberGroupIds && memberGroupIds.length > 0) ||
        (leaderGroupIds && leaderGroupIds.length > 0);

      if (hasGroupFiltering) {
        const groupConditions: string[] = [];
        const groupParams: Record<string, any> = {};

        // Điều kiện cho member groups: chỉ lấy task của chính user trong các group này
        if (memberGroupIds && memberGroupIds.length > 0 && userId) {
          groupConditions.push(
            "(task.groupUserId IN (:...memberGroupIds) AND task.assignedUserId = :userId)",
          );
          groupParams.memberGroupIds = memberGroupIds;
          groupParams.userId = userId;
        }

        // Điều kiện cho leader groups: lấy tất cả task trong các group này
        if (leaderGroupIds && leaderGroupIds.length > 0) {
          groupConditions.push("task.groupUserId IN (:...leaderGroupIds)");
          groupParams.leaderGroupIds = leaderGroupIds;
        }

        // Kết hợp các điều kiện với OR
        if (groupConditions.length > 0) {
          qb.andWhere(`(${groupConditions.join(" OR ")})`, groupParams);
        }

        // Nếu có assignedUserId từ DTO, áp dụng như filter bổ sung (AND với group conditions)
        // Điều này cho phép user filter thêm theo assignedUserId trong phạm vi các groups
        if (assignedUserId) {
          qb.andWhere("task.assignedUserId = :assignedUserId", {
            assignedUserId,
          });
        }
      } else {
        // Nếu không có group filtering, giữ nguyên logic cũ với assignedUserId
        if (assignedUserId) {
          qb.andWhere("task.assignedUserId = :assignedUserId", {
            assignedUserId,
          });
        }
      }

      // Search theo nhân viên ads (filter theo ID, không cần join)
      if (adsUserId) {
        qb.andWhere("task.adsUserId = :adsUserId", { adsUserId });
      }

      // Search theo sourceType
      if (sourceType) {
        qb.andWhere("task.sourceType = :sourceType", { sourceType });
      }
    };

    // Query để đếm tổng số records
    const countQueryBuilder = this.repository.createQueryBuilder("task");
    applyFilters(countQueryBuilder);
    const total = await countQueryBuilder.getCount();

    // Query để lấy data với relations
    const dataQueryBuilder = this.repository.createQueryBuilder("task");
    applyFilters(dataQueryBuilder);

    const skip = (page - 1) * limit;
    const data = await dataQueryBuilder
      .leftJoin("task.assignedUser", "assignedUser")
      .leftJoin("task.assignedByUser", "assignedByUser")
      .leftJoin("task.adsUser", "adsUser")
      .leftJoinAndSelect("task.customer", "customer")
      .leftJoinAndSelect("task.status", "status")
      .leftJoinAndSelect("task.action", "action")
      .leftJoinAndSelect("task.order", "order")
      .leftJoinAndSelect("order.items", "orderItems")
      .addSelect([
        "assignedUser.id",
        "assignedUser.fullName",
        "assignedByUser.id",
        "assignedByUser.fullName",
        "adsUser.id",
        "adsUser.fullName",
      ])
      .skip(skip)
      .take(limit)
      .orderBy("task.isPendingInteraction", "DESC") // Ưu tiên task chưa tương tác lên đầu
      .addOrderBy("task.createdAt", "DESC") // Sau đó sắp xếp theo ngày tạo mới nhất
      .getMany();

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async findById(id: string): Promise<TelesalesTaskEntity | null> {
    const task = await this.repository
      .createQueryBuilder("task")
      .leftJoin("task.assignedUser", "assignedUser")
      .leftJoin("task.assignedByUser", "assignedByUser")
      .leftJoin("task.adsUser", "adsUser")
      .leftJoinAndSelect("task.customer", "customer")
      .leftJoinAndSelect("task.status", "status")
      .leftJoinAndSelect("task.action", "action")
      .addSelect([
        "assignedUser.id",
        "assignedUser.fullName",
        "assignedByUser.id",
        "assignedByUser.fullName",
        "adsUser.id",
        "adsUser.fullName",
      ])
      .where("task.id = :id", { id })
      .getOne();
    return task;
  }

  /**
   * Tìm task theo conversationId hoặc psid từ metadata
   */
  async findByConversationIdOrPsid(
    conversationId?: string,
    psid?: string,
  ): Promise<TelesalesTaskEntity | null> {
    if (!conversationId && !psid) {
      return null;
    }

    const queryBuilder = this.repository.createQueryBuilder("task");

    if (conversationId) {
      queryBuilder.orWhere(
        "task.metadata->>'conversationId' = :conversationId",
        {
          conversationId,
        },
      );
    }

    if (psid) {
      queryBuilder.orWhere("task.metadata->>'psid' = :psid", { psid });
    }

    return queryBuilder
      .leftJoin("task.assignedUser", "assignedUser")
      .leftJoin("task.assignedByUser", "assignedByUser")
      .leftJoin("task.adsUser", "adsUser")
      .leftJoinAndSelect("task.customer", "customer")
      .leftJoinAndSelect("task.status", "status")
      .leftJoinAndSelect("task.action", "action")
      .addSelect([
        "assignedUser.id",
        "assignedUser.fullName",
        "assignedByUser.id",
        "assignedByUser.fullName",
        "adsUser.id",
        "adsUser.fullName",
      ])
      .orderBy("task.createdAt", "DESC")
      .getOne();
  }

  async create(
    data: Partial<TelesalesTaskEntity>,
  ): Promise<TelesalesTaskEntity> {
    const task = this.repository.create(data);
    return this.repository.save(task);
  }

  async update(
    id: string,
    data: Partial<TelesalesTaskEntity>,
  ): Promise<TelesalesTaskEntity> {
    await this.repository.update(id, data);
    const task = await this.repository
      .createQueryBuilder("task")
      .leftJoin("task.assignedUser", "assignedUser")
      .leftJoin("task.assignedByUser", "assignedByUser")
      .leftJoin("task.adsUser", "adsUser")
      .leftJoinAndSelect("task.customer", "customer")
      .leftJoinAndSelect("task.status", "status")
      .leftJoinAndSelect("task.action", "action")
      .addSelect([
        "assignedUser.id",
        "assignedUser.fullName",
        "assignedByUser.id",
        "assignedByUser.fullName",
        "adsUser.id",
        "adsUser.fullName",
      ])
      .where("task.id = :id", { id })
      .getOne();
    if (!task) {
      throw new Error(`TelesalesTask with id ${id} not found`);
    }
    return task;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async countByStatus(
    statusId: string,
    assignedUserId?: string,
    memberGroupIds?: string[],
    leaderGroupIds?: string[],
    userId?: string,
  ): Promise<{ total: number; pendingInteraction: number }> {
    // Helper function để apply group filtering logic
    const applyGroupFiltering = (
      qb: ReturnType<typeof this.repository.createQueryBuilder>,
    ) => {
      const hasGroupFiltering =
        (memberGroupIds && memberGroupIds.length > 0) ||
        (leaderGroupIds && leaderGroupIds.length > 0);

      if (hasGroupFiltering) {
        const groupConditions: string[] = [];
        const groupParams: Record<string, any> = {};

        // Điều kiện cho member groups: chỉ đếm task của chính user trong các group này
        if (memberGroupIds && memberGroupIds.length > 0 && userId) {
          groupConditions.push(
            "(task.groupUserId IN (:...memberGroupIds) AND task.assignedUserId = :userId)",
          );
          groupParams.memberGroupIds = memberGroupIds;
          groupParams.userId = userId;
        }

        // Điều kiện cho leader groups: đếm tất cả task trong các group này
        if (leaderGroupIds && leaderGroupIds.length > 0) {
          groupConditions.push("task.groupUserId IN (:...leaderGroupIds)");
          groupParams.leaderGroupIds = leaderGroupIds;
        }

        // Kết hợp các điều kiện với OR
        if (groupConditions.length > 0) {
          qb.andWhere(`(${groupConditions.join(" OR ")})`, groupParams);
        }

        // Nếu có assignedUserId từ tham số, áp dụng như filter bổ sung
        if (assignedUserId) {
          qb.andWhere("task.assignedUserId = :assignedUserId", {
            assignedUserId,
          });
        }
      } else {
        // Nếu không có group filtering, giữ nguyên logic cũ với assignedUserId
        if (assignedUserId) {
          qb.andWhere("task.assignedUserId = :assignedUserId", {
            assignedUserId,
          });
        }
      }
    };

    const totalQuery = this.repository
      .createQueryBuilder("task")
      .where("task.statusId = :statusId", { statusId });
    applyGroupFiltering(totalQuery);

    const pendingQuery = this.repository
      .createQueryBuilder("task")
      .where("task.statusId = :statusId", { statusId })
      .andWhere("task.isPendingInteraction = :isPendingInteraction", {
        isPendingInteraction: true,
      });
    applyGroupFiltering(pendingQuery);

    const total = await totalQuery.getCount();
    const pendingInteraction = await pendingQuery.getCount();

    return { total, pendingInteraction };
  }
}
