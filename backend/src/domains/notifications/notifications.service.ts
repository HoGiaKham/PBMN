import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { NotificationPayload } from "src/shared/types/notification.type";
import { Repository } from "typeorm";
import { GetNotificationsDto } from "./dto/get-notifications.dto";
import { UpdateNotifcationDto } from "./dto/update-notification.dto";
import { Notification } from "./entities/notification.entity";
import { NotificationStatus } from "./enums/notification-status.enum";
import { NotificationType } from "./enums/notification-type.enum";

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async getNotifications(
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

  async markRead(
    userId: string,
    id: string,
    dto: UpdateNotifcationDto,
  ): Promise<HttpResult> {
    const n = await this.notificationRepo.findOne({ where: { id, userId } });
    if (!n) throw new NotFoundException("Notification not found");

    n.isRead = dto.isRead;
    n.readAt = dto.isRead ? new Date() : null;
    await this.notificationRepo.save(n);

    return {
      success: true,
      data: n,
      message: dto.isRead ? "Marked as read" : "Marked as unread",
    };
  }

  async remove(userId: string, id: string): Promise<HttpResult> {
    const n = await this.notificationRepo.findOne({ where: { id, userId } });
    if (!n) throw new NotFoundException("Notification not found");

    await this.notificationRepo.delete({ id, userId });
    return { success: true, message: "Deleted" };
  }

  /**
   * Gửi thông báo đến 1 user + lưu DB
   * - Lưu trước để có id/createdAt, rồi mới emit ra socket
   */
  async notifyUser(
    userId: string | number,
    payload: NotificationPayload,
  ): Promise<Notification> {
    const normalizedUserId = String(userId);
    // 1. Lưu DB
    const entity = this.notificationRepo.create({
      userId: normalizedUserId,
      type: (payload as any).type ?? NotificationType.INFO, // nếu dùng enum
      status: (payload as any).status ?? NotificationStatus.DEFAULT,
      title: (payload as any).title ?? "", // nếu payload có title
      content: payload.content ?? "",
      meta: payload.meta ?? null,
      isRead: false,
      readAt: null,
    });

    const saved = await this.notificationRepo.save(entity);

    // 2. Emit socket với id/createdAt kèm theo
    this.notificationGateway.notifyUser(normalizedUserId, {
      ...payload,
      id: String(saved.id),
      timestamp: saved.createdAt?.toISOString?.() ?? new Date().toISOString(),
    } as any);

    return saved;
  }

  /**
   * Gửi thông báo broadcast tới tất cả client + lưu 1 bản ghi "system"
   * - userId = null để đánh dấu thông báo hệ thống
   */
  async notifyAll(payload: NotificationPayload): Promise<HttpResult> {
    // 1) Lưu DB (broadcast hệ thống)
    const systemEntity = this.notificationRepo.create({
      userId: null,
      type: (payload as any).type ?? NotificationType.SYSTEM,
      status: (payload as any).status ?? NotificationStatus.DEFAULT,
      title: (payload as any).title ?? "",
      content: payload.content ?? "",
      meta: payload.meta ?? null,
      isRead: false,
      readAt: null,
    });

    const saved = await this.notificationRepo.save(systemEntity);

    // 2) Emit socket tới tất cả
    this.notificationGateway.sendToAll("notify", {
      ...payload,
      id: String(saved.id),
      timestamp: saved.createdAt?.toISOString?.() ?? new Date().toISOString(),
    } as any);

    return { success: true, message: "Notify Success" };
  }
}
