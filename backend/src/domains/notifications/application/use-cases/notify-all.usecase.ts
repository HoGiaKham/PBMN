import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { NotificationPayload } from "src/shared/types/notification.type";
import { Repository } from "typeorm";
import { Notification } from "../../domain/entities/notification.entity";
import { NotificationStatus } from "../enums/notification-status.enum";
import { NotificationType } from "../enums/notification-type.enum";

@Injectable()
export class NotifyAllUseCase {
  private readonly logger = new Logger(NotifyAllUseCase.name);

  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  /**
   * Gửi thông báo broadcast tới tất cả client + lưu 1 bản ghi "system"
   * - userId = null để đánh dấu thông báo hệ thống
   *
   * @param payload - Notification payload
   * @returns HttpResult
   */
  async execute(payload: NotificationPayload): Promise<HttpResult> {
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

