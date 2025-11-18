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
    assignedUserId?: string;
    adsUserId?: string;
    sourceType?: string;
    search?: string;
    page?: number;
    limit?: number;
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
      assignedUserId,
      adsUserId,
      sourceType,
      search,
      page = 1,
      limit = 20,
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

      // Search theo statusId (ưu tiên hơn status)
      if (statusId) {
        qb.andWhere("task.statusId = :statusId", { statusId });
      } else if (status) {
        // Search theo trạng thái (status có thể là statusId hoặc status code)
        const isUuid =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            status,
          );
        if (isUuid) {
          // Nếu là UUID, filter trực tiếp theo statusId, không cần join
          qb.andWhere("task.statusId = :statusId", {
            statusId: status,
          });
        } else {
          // Nếu là code, cần join bảng status để filter theo code
          // Dùng alias khác để tránh xung đột với query data
          qb.leftJoin("task.status", "statusFilter").andWhere(
            "statusFilter.code = :statusCode",
            {
              statusCode: status,
            },
          );
        }
      }

      // Search theo user được assign (filter theo ID, không cần join)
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
      .orderBy("task.createdAt", "DESC")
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
}
