import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { Repository } from "typeorm";
import { GetNotificationsDto } from "../dto/get-notifications.dto";
import { Notification } from "../../domain/entities/notification.entity";

@Injectable()
export class GetNotificationsUseCase {
  private readonly logger = new Logger(GetNotificationsUseCase.name);

  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
  ) {}

  /**
   * Get notifications
   *
   * @param userId - User ID
   * @param query - Get notifications query parameters
   * @returns PaginatedResult<Notification>
   */
  async execute(
    userId: string,
    query: GetNotificationsDto,
  ): Promise<PaginatedResult<Notification>> {
    const { page = 1, limit = 20, isRead, type, status, search } = query;

    const qb = this.notificationRepo
      .createQueryBuilder("n")
      .where("(n.userId = :userId OR n.userId IS NULL)", { userId });

    if (typeof isRead === "boolean") {
      qb.andWhere("n.isRead = :isRead", { isRead });
    }

    if (type) {
      qb.andWhere("n.type = :type", { type });
    }

    if (status) {
      qb.andWhere("n.status = :status", { status });
    }

    if (search) {
      // escape % và _ để không phá pattern LIKE
      const escaped = search.replace(/[%_]/g, (s) => "\\" + s);
      const kw = `%${escaped}%`;

      // Lấy loại DB từ data source (TypeORM v0.3+)
      const dbType = this.notificationRepo.manager.connection.options
        .type as string;
      // nếu bạn dùng DataSource: this.notificationRepo.manager.dataSource.options.type

      if (dbType === "postgres") {
        // Postgres: ILIKE
        qb.andWhere("(n.title ILIKE :kw OR n.content ILIKE :kw)", { kw });
      } else {
        // MySQL/MariaDB: chỉ dùng LIKE (case-insensitive nếu collation *_ci)
        // Nếu muốn chắc chắn, thêm COLLATE cụ thể của bảng/cột bạn:
        // qb.andWhere('(n.title LIKE :kw COLLATE utf8mb4_unicode_ci OR n.content LIKE :kw COLLATE utf8mb4_unicode_ci)', { kw })
        qb.andWhere("(n.title LIKE :kw OR n.content LIKE :kw)", { kw });
      }
    }

    qb.orderBy("n.createdAt", "DESC")
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();
    return { total, page, limit, data };
  }
}

