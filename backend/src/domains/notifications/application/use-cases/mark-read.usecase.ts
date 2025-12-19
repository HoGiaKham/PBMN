import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { Repository } from "typeorm";
import { UpdateNotifcationDto } from "../dto/update-notification.dto";
import { Notification } from "../../domain/entities/notification.entity";

@Injectable()
export class MarkReadUseCase {
  private readonly logger = new Logger(MarkReadUseCase.name);

  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
  ) {}

  /**
   * Mark notification as read/unread
   *
   * @param userId - User ID
   * @param id - Notification ID
   * @param dto - Update notification DTO
   * @returns HttpResult
   */
  async execute(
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
}

