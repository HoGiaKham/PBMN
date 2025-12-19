import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { Repository } from "typeorm";
import { Notification } from "../../domain/entities/notification.entity";

@Injectable()
export class RemoveNotificationUseCase {
  private readonly logger = new Logger(RemoveNotificationUseCase.name);

  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
  ) {}

  /**
   * Remove notification
   *
   * @param userId - User ID
   * @param id - Notification ID
   * @returns HttpResult
   */
  async execute(userId: string, id: string): Promise<HttpResult> {
    const n = await this.notificationRepo.findOne({ where: { id, userId } });
    if (!n) throw new NotFoundException("Notification not found");

    await this.notificationRepo.delete({ id, userId });
    return { success: true, message: "Deleted" };
  }
}

