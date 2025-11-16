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
    userId?: string;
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
      userId,
      adsUserId,
      sourceType,
      search,
      page = 1,
      limit = 20,
    } = params;

    const queryBuilder = this.repository.createQueryBuilder("task");

    // Join các bảng cần thiết
    queryBuilder
      .leftJoin("task.user", "user")
      .leftJoin("task.adsUser", "adsUser")
      .leftJoin("task.customer", "customer")
      .leftJoin("task.status", "status");

    // General search - tìm trong phone, customerName, hoặc metadata
    if (search) {
      queryBuilder.andWhere(
        "(task.phone ILIKE :search OR task.customerName ILIKE :search OR task.metadata::text ILIKE :search)",
        { search: `%${search}%` },
      );
    }

    // Search theo số điện thoại
    if (phone) {
      queryBuilder.andWhere("task.phone ILIKE :phone", { phone: `%${phone}%` });
    }

    // Search theo tên khách hàng
    if (customerName) {
      queryBuilder.andWhere("task.customerName ILIKE :customerName", {
        customerName: `%${customerName}%`,
      });
    }

    // Search theo statusId (ưu tiên hơn status)
    if (statusId) {
      queryBuilder.andWhere("task.statusId = :statusId", { statusId });
    } else if (status) {
      // Search theo trạng thái (status có thể là statusId hoặc status code)
      const isUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          status,
        );
      if (isUuid) {
        queryBuilder.andWhere("task.statusId = :statusId", {
          statusId: status,
        });
      } else {
        queryBuilder.andWhere("status.code = :statusCode", {
          statusCode: status,
        });
      }
    }

    // Search theo user đảm nhận
    if (userId) {
      queryBuilder.andWhere("task.userId = :userId", { userId });
    }

    // Search theo nhân viên ads
    if (adsUserId) {
      queryBuilder.andWhere("task.adsUserId = :adsUserId", { adsUserId });
    }

    // Search theo sourceType
    if (sourceType) {
      queryBuilder.andWhere("task.sourceType = :sourceType", { sourceType });
    }

    const skip = (page - 1) * limit;
    queryBuilder
      .leftJoinAndSelect("task.user", "user")
      .leftJoinAndSelect("task.adsUser", "adsUser")
      .leftJoinAndSelect("task.customer", "customer")
      .leftJoinAndSelect("task.status", "status")
      .skip(skip)
      .take(limit)
      .orderBy("task.createdAt", "DESC");

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async findById(id: string): Promise<TelesalesTaskEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ["user", "adsUser", "customer", "status"],
    });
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
      .leftJoinAndSelect("task.user", "user")
      .leftJoinAndSelect("task.adsUser", "adsUser")
      .leftJoinAndSelect("task.customer", "customer")
      .leftJoinAndSelect("task.status", "status")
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
    const task = await this.repository.findOne({
      where: { id },
      relations: ["user", "adsUser", "customer", "status"],
    });
    if (!task) {
      throw new Error(`TelesalesTask with id ${id} not found`);
    }
    return task;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
