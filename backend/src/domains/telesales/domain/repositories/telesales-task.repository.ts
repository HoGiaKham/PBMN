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
  ) { }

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
    flowId?: string; // Filter theo flow ID
    fromDate?: string; // Filter theo createdAt từ ngày (ISO string)
    toDate?: string; // Filter theo createdAt đến ngày (ISO string)
    hasOrder?: boolean; // Filter theo có đơn hàng hay không (true: có đơn hàng, false: không có đơn hàng)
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
      flowId,
      fromDate,
      toDate,
      hasOrder,
    } = params;

    // Helper function để apply các điều kiện filter
    const applyFilters = (
      qb: ReturnType<typeof this.repository.createQueryBuilder>,
    ) => {
      // Group-based filtering logic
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
      // QUAN TRỌNG: Chỉ thêm điều kiện group nếu có ít nhất một điều kiện hợp lệ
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

      // Search theo nhân viên ads (filter theo ID, không cần join)
      if (adsUserId) {
        qb.andWhere("task.adsUserId = :adsUserId", { adsUserId });
      }

      // Search theo sourceType
      if (sourceType) {
        qb.andWhere("task.sourceType = :sourceType", { sourceType });
      }

      // Filter theo flowId
      if (flowId) {
        qb.andWhere("task.flowId = :flowId", { flowId });
      }

      // Filter theo thời gian tạo/cập nhật task
      const fromDateTime = fromDate ? new Date(fromDate) : null;
      if (fromDateTime) {
        fromDateTime.setUTCHours(0, 0, 0, 0);
      }

      const toDateTime = toDate ? new Date(toDate) : null;
      if (toDateTime) {
        toDateTime.setUTCHours(23, 59, 59, 999);
      }

      if (fromDateTime && toDateTime) {
        qb.andWhere(
          `((task.createdAt BETWEEN :fromDate AND :toDate) OR (task.updatedAt BETWEEN :fromDate AND :toDate))`,
          {
            fromDate: fromDateTime,
            toDate: toDateTime,
          },
        );
      } else if (fromDateTime) {
        qb.andWhere(
          `((task.createdAt >= :fromDate) OR (task.updatedAt >= :fromDate))`,
          {
            fromDate: fromDateTime,
          },
        );
      } else if (toDateTime) {
        qb.andWhere(
          `((task.createdAt <= :toDate) OR (task.updatedAt <= :toDate))`,
          {
            toDate: toDateTime,
          },
        );
      }

      // Filter theo có đơn hàng hay không
      if (hasOrder !== undefined) {
        if (hasOrder === true) {
          // Có đơn hàng: orderId IS NOT NULL
          qb.andWhere("task.orderId IS NOT NULL");
        } else {
          // Không có đơn hàng: orderId IS NULL
          qb.andWhere("task.orderId IS NULL");
        }
      }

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
      .addSelect([
        "assignedUser.id",
        "assignedUser.username",
        "assignedUser.fullName",
      ])
      .leftJoin("task.assignedByUser", "assignedByUser")
      .addSelect([
        "assignedByUser.id",
        "assignedByUser.username",
        "assignedByUser.fullName",
      ])
      .leftJoin("task.adsUser", "adsUser")
      .addSelect([
        "adsUser.id",
        "adsUser.username",
        "adsUser.fullName"
      ])
      .leftJoinAndSelect("task.customer", "customer")
      .leftJoinAndSelect("task.status", "status")
      .leftJoinAndSelect("task.action", "action")
      .leftJoinAndSelect("task.order", "order")
      .leftJoinAndSelect("order.items", "orderItems")
      .leftJoin("task.flow", "flow")
      .addSelect(["flow.id", "flow.name"])
      .skip(skip)
      .take(limit)
      .orderBy("task.isPendingInteraction", "DESC") // Ưu tiên task chưa tương tác lên đầu
      .addOrderBy("task.updatedAt", "ASC") // Sau đó sắp xếp theo ngày cập nhất lần cuối
      .getMany();

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async findById(id: string): Promise<TelesalesTaskEntity | null> {
    return await this.repository
      .createQueryBuilder("task")
      .leftJoin("task.assignedUser", "assignedUser")
      .addSelect([
        "assignedUser.id",
        "assignedUser.username",
        "assignedUser.fullName",
      ])
      .leftJoin("task.assignedByUser", "assignedByUser")
      .addSelect([
        "assignedByUser.id",
        "assignedByUser.username",
        "assignedByUser.fullName",
      ])
      .leftJoin("task.adsUser", "adsUser")
      .addSelect([
        "adsUser.id",
        "adsUser.username",
        "adsUser.fullName"
      ])
      .leftJoinAndSelect("task.customer", "customer")
      .leftJoinAndSelect("task.status", "status")
      .leftJoinAndSelect("task.action", "action")
      .leftJoinAndSelect("task.order", "order")
      .leftJoinAndSelect("order.items", "orderItems")
      .leftJoin("task.flow", "flow")
      .addSelect(["flow.id", "flow.name"])
      .where("task.id = :id", { id })
      .getOne();
  }

  /**
   * Tìm task theo conversationId, psid, hoặc phones từ metadata
   * Chỉ lấy task có is_complete = false
   */
  async findByConversationIdOrPsidOrPhones(
    conversationId?: string,
    psid?: string,
    phones?: Array<{ international: string; national: string; raw: string }>,
  ): Promise<TelesalesTaskEntity | null> {
    if (!conversationId && !psid && (!phones || phones.length === 0)) {
      return null;
    }

    const queryBuilder = this.repository.createQueryBuilder("task");
    const conditions: string[] = [];
    const parameters: Record<string, any> = {};

    // Điều kiện 1: Tìm theo conversationId trong metadata
    if (conversationId) {
      conditions.push("task.metadata->>'conversationId' = :conversationId");
      parameters.conversationId = conversationId;
    }

    // Điều kiện 2: Tìm theo psid trong metadata
    if (psid) {
      conditions.push("task.metadata->>'psid' = :psid");
      parameters.psid = psid;
    }

    // Điều kiện 3: Tìm theo phones (international hoặc national)
    if (phones && phones.length > 0) {
      const phoneConditions: string[] = [];
      phones.forEach((phone, index) => {
        const intKey = `phoneInt${index}`;
        const natKey = `phoneNat${index}`;
        parameters[intKey] = phone.international;
        parameters[natKey] = phone.national;

        // Fix: Cast parameters thành text để PostgreSQL xác định được kiểu dữ liệu
        phoneConditions.push(
          `(
            task.phones::jsonb @> jsonb_build_array(jsonb_build_object('international', CAST(:${intKey} AS TEXT))) OR
            task.phones::jsonb @> jsonb_build_array(jsonb_build_object('national', CAST(:${natKey} AS TEXT)))
          )`,
        );
      });
      if (phoneConditions.length > 0) {
        conditions.push(`(${phoneConditions.join(" OR ")})`);
      }
    }

    if (conditions.length === 0) {
      return null;
    }

    queryBuilder.where(`(${conditions.join(" OR ")})`, parameters);

    // Điều kiện bắt buộc: is_complete = false
    queryBuilder.andWhere("task.isComplete = :isComplete", { isComplete: false });

    return queryBuilder
      .leftJoinAndSelect("task.assignedUser", "assignedUser")
      .leftJoinAndSelect("task.assignedByUser", "assignedByUser")
      .leftJoinAndSelect("task.adsUser", "adsUser")
      .leftJoinAndSelect("task.customer", "customer")
      .leftJoinAndSelect("task.status", "status")
      .leftJoinAndSelect("task.action", "action")
      .orderBy("task.createdAt", "DESC")
      .getOne();
  }

  /**
   * Tìm task theo conversationId hoặc psid từ metadata
   * Bao gồm cả task đã complete (is_complete = true) và chưa complete (is_complete = false)
   */
  async findByConversationIdIncludeComplete(
    conversationId?: string
  ): Promise<TelesalesTaskEntity | null> {
    if (!conversationId) {
      return null;
    }

    const queryBuilder = this.repository.createQueryBuilder("task");
    const conditions: string[] = [];
    const parameters: Record<string, any> = {};

    // Điều kiện 1: Tìm theo conversationId trong metadata
    if (conversationId) {
      conditions.push("task.metadata->>'conversationId' = :conversationId");
      parameters.conversationId = conversationId;
    }

    // Điều kiện 2: Tìm theo psid trong metadata
    // if (psid) {
    //   conditions.push("task.metadata->>'psid' = :psid");
    //   parameters.psid = psid;
    // }

    if (conditions.length === 0) {
      return null;
    }

    queryBuilder.where(`(${conditions.join(" OR ")})`, parameters);

    // KHÔNG filter theo isComplete - lấy cả task đã complete và chưa complete

    return queryBuilder
      .leftJoinAndSelect("task.assignedUser", "assignedUser")
      .leftJoinAndSelect("task.assignedByUser", "assignedByUser")
      .leftJoinAndSelect("task.adsUser", "adsUser")
      .leftJoinAndSelect("task.customer", "customer")
      .leftJoinAndSelect("task.status", "status")
      .leftJoinAndSelect("task.action", "action")
      .orderBy("task.createdAt", "DESC")
      .getOne();
  }

  /**
   * Tìm task theo phones (international hoặc national)
   * Bao gồm cả task đã complete (is_complete = true) và chưa complete (is_complete = false)
   */
  async findByPhonesIncludeComplete(
    phones: Array<{ international: string; national: string; raw: string }>,
  ): Promise<TelesalesTaskEntity | null> {
    if (!phones || phones.length === 0) {
      return null;
    }

    const queryBuilder = this.repository.createQueryBuilder("task");
    const phoneConditions: string[] = [];
    const parameters: Record<string, any> = {};

    // Tìm theo phones (international hoặc national)
    phones.forEach((phone, index) => {
      const intKey = `phoneInt${index}`;
      const natKey = `phoneNat${index}`;
      parameters[intKey] = phone.international;
      parameters[natKey] = phone.national;

      phoneConditions.push(
        `(
          task.phones::jsonb @> jsonb_build_array(jsonb_build_object('international', CAST(:${intKey} AS TEXT))) OR
          task.phones::jsonb @> jsonb_build_array(jsonb_build_object('national', CAST(:${natKey} AS TEXT)))
        )`,
      );
    });

    if (phoneConditions.length === 0) {
      return null;
    }

    queryBuilder.where(`(${phoneConditions.join(" OR ")})`, parameters);

    // KHÔNG filter theo isComplete - lấy cả task đã complete và chưa complete

    return queryBuilder
      .leftJoinAndSelect("task.assignedUser", "assignedUser")
      .leftJoinAndSelect("task.assignedByUser", "assignedByUser")
      .leftJoinAndSelect("task.adsUser", "adsUser")
      .leftJoinAndSelect("task.customer", "customer")
      .leftJoinAndSelect("task.status", "status")
      .leftJoinAndSelect("task.action", "action")
      .orderBy("task.createdAt", "DESC")
      .getOne();
  }

  // /**
  //  * Tìm task theo conversationId, psid, hoặc phones từ metadata
  //  * Bao gồm cả task đã complete (is_complete = true) và chưa complete (is_complete = false)
  //  * @deprecated Sử dụng findByConversationIdOrPsidIncludeComplete hoặc findByPhonesIncludeComplete thay thế
  //  */
  // async findByConversationIdOrPsidOrPhonesIncludeComplete(
  //   conversationId?: string,
  //   psid?: string,
  //   phones?: Array<{ international: string; national: string; raw: string }>,
  // ): Promise<TelesalesTaskEntity | null> {
  //   if (!conversationId && !psid && (!phones || phones.length === 0)) {
  //     return null;
  //   }

  //   const queryBuilder = this.repository.createQueryBuilder("task");
  //   const conditions: string[] = [];
  //   const parameters: Record<string, any> = {};

  //   // Điều kiện 1: Tìm theo conversationId trong metadata
  //   if (conversationId) {
  //     conditions.push("task.metadata->>'conversationId' = :conversationId");
  //     parameters.conversationId = conversationId;
  //   }

  //   // Điều kiện 2: Tìm theo psid trong metadata
  //   if (psid) {
  //     conditions.push("task.metadata->>'psid' = :psid");
  //     parameters.psid = psid;
  //   }

  //   // Điều kiện 3: Tìm theo phones (international hoặc national)
  //   if (phones && phones.length > 0) {
  //     const phoneConditions: string[] = [];
  //     phones.forEach((phone, index) => {
  //       const intKey = `phoneInt${index}`;
  //       const natKey = `phoneNat${index}`;
  //       parameters[intKey] = phone.international;
  //       parameters[natKey] = phone.national;

  //       phoneConditions.push(
  //         `(
  //           task.phones::jsonb @> jsonb_build_array(jsonb_build_object('international', CAST(:${intKey} AS TEXT))) OR
  //           task.phones::jsonb @> jsonb_build_array(jsonb_build_object('national', CAST(:${natKey} AS TEXT)))
  //         )`,
  //       );
  //     });
  //     if (phoneConditions.length > 0) {
  //       conditions.push(`(${phoneConditions.join(" OR ")})`);
  //     }
  //   }

  //   if (conditions.length === 0) {
  //     return null;
  //   }

  //   queryBuilder.where(`(${conditions.join(" OR ")})`, parameters);

  //   // KHÔNG filter theo isComplete - lấy cả task đã complete và chưa complete

  //   return queryBuilder
  //     .leftJoinAndSelect("task.assignedUser", "assignedUser")
  //     .leftJoinAndSelect("task.assignedByUser", "assignedByUser")
  //     .leftJoinAndSelect("task.adsUser", "adsUser")
  //     .leftJoinAndSelect("task.customer", "customer")
  //     .leftJoinAndSelect("task.status", "status")
  //     .leftJoinAndSelect("task.action", "action")
  //     .orderBy("task.createdAt", "DESC")
  //     .getOne();
  // }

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
      .leftJoinAndSelect("task.assignedUser", "assignedUser")
      .leftJoinAndSelect("task.assignedByUser", "assignedByUser")
      .leftJoinAndSelect("task.adsUser", "adsUser")
      .leftJoinAndSelect("task.customer", "customer")
      .leftJoinAndSelect("task.status", "status")
      .leftJoinAndSelect("task.action", "action")
      .leftJoinAndSelect("task.order", "order")
      .leftJoinAndSelect("order.items", "orderItems")
      .leftJoin("task.flow", "flow")
      .addSelect(["flow.id", "flow.name"])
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
