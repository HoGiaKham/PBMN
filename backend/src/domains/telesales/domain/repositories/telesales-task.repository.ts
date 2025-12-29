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
    fromDate?: string; // Filter theo thời gian từ ngày (ISO string)
    toDate?: string; // Filter theo thời gian đến ngày (ISO string)
    dateFilterType?: "createdAt" | "orderCreatedAt"; // Loại filter: createdAt hoặc orderCreatedAt
    orderFromDate?: string; // Filter theo ngày tạo đơn hàng (từ ngày) - ISO string (deprecated)
    orderToDate?: string; // Filter theo ngày tạo đơn hàng (đến ngày) - ISO string (deprecated)
    hasOrder?: boolean; // Filter theo có đơn hàng hay không (true: có đơn hàng, false: không có đơn hàng)
    orderBy?: string; // Sắp xếp theo: assignedUser, createdAt, updatedAt
    orderDirection?: "ASC" | "DESC"; // Hướng sắp xếp: ASC, DESC
    isPendingInteraction?: boolean; // Filter theo isPendingInteraction (true: có, false: không, undefined: không check)
    isUnassigned?: boolean; // Filter theo tác nghiệp chưa được gán (flowId, assignedUserId, groupUserId đều null)
    isUnassignedAdsUser?: boolean; // Filter theo tác nghiệp chưa được gán (flowId, assignedUserId, groupUserId đều null)
    isMarketingMode?: boolean; // Nếu true, sẽ filter theo adsUserIds thay vì group-based filtering
    adsUserIds?: string[]; // Danh sách adsUserId để filter (dùng trong marketing mode)
    isUpdateFlowPermission?: boolean; // Quyền để xem những tác nghiệp chưa có luồng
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
      dateFilterType,
      hasOrder,
      orderBy,
      orderDirection,
      isPendingInteraction,
      isUnassigned,
      isUnassignedAdsUser,
      isMarketingMode,
      adsUserIds,
      isUpdateFlowPermission = false,
    } = params;

    // Helper function để apply các điều kiện filter
    const applyFilters = (
      qb: ReturnType<typeof this.repository.createQueryBuilder>,
    ) => {
      // Marketing mode: filter theo adsUserIds
      if (isMarketingMode && adsUserIds && adsUserIds.length > 0) {
        // Filter theo tác nghiệp chưa được gán adsUser
        if (isUnassignedAdsUser === true) {
          qb.andWhere("task.adsUserId IS NULL");
        } else {
          // Filter theo adsUserIds nếu không phải unassigned
          if (leaderGroupIds && leaderGroupIds.length > 0) {
            qb.andWhere("(task.adsUserId IN (:...adsUserIds))", {
              adsUserIds: adsUserIds,
            });
          } else {
            qb.andWhere("task.adsUserId IN (:...adsUserIds)", {
              adsUserIds: adsUserIds,
            });
          }
        }

        // Filter theo tác nghiệp chưa được gán (flowId, assignedUserId, groupUserId đều null)
        if (isUnassigned === true) {
          qb.andWhere(
            "(task.flowId IS NULL OR task.groupUserId IS NULL OR task.assignedUserId IS NULL)",
          );
        }
      } else {
        // Group-based filtering logic (cho telesale thông thường)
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
          if (isUpdateFlowPermission)
            groupConditions.push("(task.groupUserId IN (:...leaderGroupIds) OR task.groupUserId IS NULL)");
          else
            groupConditions.push("(task.groupUserId IN (:...leaderGroupIds))");
          groupParams.leaderGroupIds = leaderGroupIds;
        }

        // Kết hợp các điều kiện với OR
        // QUAN TRỌNG: Chỉ thêm điều kiện group nếu có ít nhất một điều kiện hợp lệ
        // LƯU Ý: Khi không có group conditions, tất cả records (kể cả groupUserId = null) đều được trả về
        // Khi có group conditions, cũng bao gồm các record có groupUserId = null
        if (groupConditions.length > 0) {
          qb.andWhere(`(${groupConditions.join(" OR ")})`, groupParams);
        }

        // Filter theo tác nghiệp chưa được gán (flowId IS NULL OR groupUserId IS NULL OR assignedUserId IS NULL)
        if (isUnassigned === true) {
          qb.andWhere(
            "(task.flowId IS NULL OR task.groupUserId IS NULL OR task.assignedUserId IS NULL)",
          );
        }
      }

      // // Nếu có assignedUserId từ DTO, áp dụng như filter bổ sung (AND với group conditions)
      // // Điều này cho phép user filter thêm theo assignedUserId trong phạm vi các groups
      // // LƯU Ý: Khi filter theo assignedUserId, cũng bao gồm các record có assignedUserId = null
      if (assignedUserId) {
        qb.andWhere(
          "(task.assignedUserId = :assignedUserId)",
          {
            assignedUserId,
          },
        );
      }

      // // Search theo nhân viên ads (filter theo ID, không cần join)
      // // LƯU Ý: Nếu đang ở marketing mode, adsUserIds đã được filter ở trên
      // // Chỉ áp dụng filter này nếu không phải marketing mode hoặc có filter bổ sung từ DTO
      if (adsUserId && !isMarketingMode) {
        qb.andWhere("task.adsUserId = :adsUserId", { adsUserId });
      }

      // // Search theo sourceType
      if (sourceType) {
        qb.andWhere("task.sourceType = :sourceType", { sourceType });
      }

      // // Filter theo flowId
      // // LƯU Ý: Khi filter theo flowId, cũng bao gồm các record có flowId = null
      if (flowId) {
        qb.andWhere("(task.flowId = :flowId OR task.flowId IS NULL)", {
          flowId,
        });
      }

      // Filter theo thời gian - dựa vào dateFilterType để quyết định filter theo createdAt hay orderCreatedAt
      // Mặc định là createdAt nếu không có dateFilterType (backward compatible)
      // Nếu có search thì không filter theo time nữa
      if (!search && (fromDate || toDate)) {
        const dateField =
          dateFilterType === "orderCreatedAt"
            ? "task.orderCreatedAt"
            : "task.createdAt";

        if (fromDate && toDate) {
          // Cả fromDate và toDate: lấy các task có dateField trong khoảng ngày này
          qb.andWhere(`(DATE(${dateField}) BETWEEN DATE(:fromDate) AND DATE(:toDate))`, {
            fromDate: fromDate,
            toDate: toDate,
          });
        } else if (fromDate) {
          // Chỉ có fromDate: lấy các task có dateField >= ngày này
          qb.andWhere(`(DATE(${dateField}) >= DATE(:fromDate))`, {
            fromDate: fromDate,
          });
        } else if (toDate) {
          // Chỉ có toDate: lấy các task có dateField <= ngày này
          qb.andWhere(`(DATE(${dateField}) <= DATE(:toDate))`, {
            toDate: toDate,
          });
        }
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

      // Filter theo isPendingInteraction
      if (isPendingInteraction !== undefined) {
        qb.andWhere("task.isPendingInteraction = :isPendingInteraction", {
          isPendingInteraction,
        });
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

    // Apply joins and selects
    dataQueryBuilder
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
      .addSelect(["adsUser.id", "adsUser.username", "adsUser.fullName"])
      .leftJoinAndSelect("task.customer", "customer")
      .leftJoinAndSelect("task.status", "status")
      .leftJoinAndSelect("task.action", "action")
      .leftJoinAndSelect("task.order", "order")
      .leftJoinAndSelect("order.items", "orderItems")
      .leftJoin("orderItems.variant", "variant")
      .addSelect(["variant.name"])
      .leftJoin("task.flow", "flow")
      .addSelect(["flow.id", "flow.name", "flow.sourceCode"])
      .leftJoin("task.group", "group")
      .addSelect(["group.id", "group.name", "group.type"]);

    // Apply order by - phải apply trước skip/take
    // LUÔN LUÔN order theo isPendingInteraction trước (ưu tiên task chưa tương tác)
    dataQueryBuilder.orderBy("task.isPendingInteraction", "DESC");

    // Sau đó mới add order theo field được chọn (nếu có)
    if (orderBy && orderDirection) {
      if (orderBy === "createdAt") {
        // Sắp xếp theo ngày tạo
        dataQueryBuilder.addOrderBy("task.createdAt", orderDirection);
      } else if (orderBy === "updatedAt") {
        // Sắp xếp theo ngày cập nhật
        dataQueryBuilder.addOrderBy("task.updatedAt", orderDirection);
      }
    } else {
      // Nếu không có orderBy, mặc định sắp xếp theo ngày cập nhật
      dataQueryBuilder.addOrderBy("task.updatedAt", "ASC");
    }

    // Apply pagination
    const skip = (page - 1) * limit;
    dataQueryBuilder.skip(skip).take(limit);

    const data = await dataQueryBuilder.getMany();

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
      .addSelect(["adsUser.id", "adsUser.username", "adsUser.fullName"])
      .leftJoinAndSelect("task.customer", "customer")
      .leftJoinAndSelect("task.status", "status")
      .leftJoinAndSelect("task.action", "action")
      .leftJoinAndSelect("task.order", "order")
      .leftJoinAndSelect("order.items", "orderItems")
      .leftJoin("orderItems.variant", "variant")
      .addSelect(["variant.name"])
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
    queryBuilder.andWhere("task.isComplete = :isComplete", {
      isComplete: false,
    });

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
    conversationId?: string,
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

  async findRecentTasksByPhones(
    phones: Array<{ international: string; national: string; raw: string }>,
    limit: number = 10,
  ): Promise<TelesalesTaskEntity[]> {
    if (!phones || phones.length === 0) {
      return [];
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
      return [];
    }

    queryBuilder.where(`(${phoneConditions.join(" OR ")})`, parameters);

    return queryBuilder
      .leftJoinAndSelect("task.assignedUser", "assignedUser")
      .leftJoinAndSelect("task.assignedByUser", "assignedByUser")
      .leftJoinAndSelect("task.adsUser", "adsUser")
      .leftJoinAndSelect("task.customer", "customer")
      .leftJoinAndSelect("task.status", "status")
      .leftJoinAndSelect("task.action", "action")
      .orderBy("task.createdAt", "DESC")
      .limit(limit)
      .getMany();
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
      .leftJoin("orderItems.variant", "variant")
      .addSelect(["variant.name"])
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

  async deleteMany(ids: string[]): Promise<number> {
    if (ids.length === 0) {
      return 0;
    }
    const result = await this.repository.delete(ids);
    return result.affected || 0;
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
