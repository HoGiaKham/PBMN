import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { NotificationPayload } from "src/shared/types/notification.type";
import { Repository } from "typeorm";
import { Notification } from "../../entities/notification.entity";
import { NotificationStatus } from "../../enums/notification-status.enum";
import { NotificationType } from "../../enums/notification-type.enum";

@Injectable()
export class NotifyUserUseCase {
  private readonly logger = new Logger(NotifyUserUseCase.name);

  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  /**
   * Gửi thông báo đến 1 user + lưu DB
   * - Lưu trước để có id/createdAt, rồi mới emit ra socket
   *
   * @param userId - User ID
   * @param payload - Notification payload
   * @returns Notification
   */
  async execute(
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
}

