import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Channel } from "../../domain/entities/channel.entity";
import { ChannelProviderEnum } from "../../types/channel-provider.type";

/**
 * Use case: Lấy Channel dựa trên providerId + provider
 */
@Injectable()
export class GetChannelByProviderIdUseCase {
  constructor(
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
  ) {}

  async execute(
    providerId: string,
    provider: ChannelProviderEnum,
  ): Promise<Channel> {
    const channel = await this.channelRepo.findOne({
      where: { providerId, provider },
      relations: ["accountChannels"],
    });

    if (!channel) {
      throw new NotFoundException(
        `Không tìm thấy Channel với providerId=${providerId} và provider=${provider}`,
      );
    }

    return channel;
  }
}

