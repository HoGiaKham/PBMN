import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Channel } from "../../domain/entities/channel.entity";
import { ChannelWebhookStatusEnum } from "../../types/channel-webhook-status.enum";

/**
 * Use case: Cập nhật webhook status của channel
 */
@Injectable()
export class UpdateChannelWebhookStatusUseCase {
  constructor(
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
  ) {}

  async execute(
    channelId: string,
    status: ChannelWebhookStatusEnum,
  ): Promise<Channel> {
    const channel = await this.channelRepo.findOne({
      where: { id: channelId },
    });

    if (!channel) {
      throw new NotFoundException(`Không tìm thấy channel với ID ${channelId}`);
    }

    channel.webhookStatus = status;

    return await this.channelRepo.save(channel);
  }
}

