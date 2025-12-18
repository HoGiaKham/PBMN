import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { ChannelWebhookStatusEnum } from "src/domains/channels/application/shared/types/channel-webhook-status.enum";
import { Repository } from "typeorm";

@Injectable()
export class UpdateWebhookStatusUseCase {
  constructor(
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
  ) {}

  /**
   * Update webhook status for channel
   *
   * @param id - Channel ID
   * @param webhookStatus - New webhook status
   */
  async execute(
    id: string,
    webhookStatus: ChannelWebhookStatusEnum,
  ): Promise<void> {
    await this.channelRepo.update({ id }, { webhookStatus });
  }
}

