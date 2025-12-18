import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AdChannel } from "../../domain/entities/ad-channel.entity";
import { ChannelWebhookStatusEnum } from "../../types/channel-webhook-status.enum";

/**
 * Use case: Cập nhật webhook status của ad channel
 */
@Injectable()
export class UpdateAdChannelWebhookStatusUseCase {
  constructor(
    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,
  ) {}

  async execute(
    channelId: string,
    status: ChannelWebhookStatusEnum,
  ): Promise<AdChannel> {
    const channel = await this.adChannelRepo.findOne({
      where: { id: channelId },
    });

    if (!channel) {
      throw new NotFoundException(`Không tìm thấy channel với ID ${channelId}`);
    }

    channel.webhookStatus = status;

    return await this.adChannelRepo.save(channel);
  }
}

