import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CreateOrUpdateChannelDto } from "../dto/create-or-update-channel.dto";
import { Channel } from "../../domain/entities/channel.entity";
import { AccountChannel } from "../../domain/entities/account-channel.entity";

/**
 * Use case: Tạo hoặc cập nhật nhiều channels
 */
@Injectable()
export class CreateOrUpdateChannelsUseCase {
  constructor(
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
  ) {}

  async execute(dtos: CreateOrUpdateChannelDto[]): Promise<Channel[]> {
    const results: Channel[] = [];

    for (const dto of dtos) {
      let channel = await this.channelRepo.findOne({
        where: {
          providerId: dto.providerId,
          provider: dto.provider,
        },
      });

      if (channel) {
        channel = this.channelRepo.merge(channel, dto);
      } else {
        channel = this.channelRepo.create(dto);
      }

      const savedChannel = await this.channelRepo.save(channel);
      results.push(savedChannel);

      const existingAccountChannel = await this.accountChannelRepo.findOne({
        where: {
          accountId: dto.accountId,
          channelId: savedChannel.id,
          userId: dto.userId,
        },
      });

      if (existingAccountChannel) {
        await this.accountChannelRepo.update(
          { id: existingAccountChannel.id },
          {
            accessToken: dto.accessToken,
            expiresAt: dto.expiresAt,
          },
        );
      } else {
        await this.accountChannelRepo.insert({
          accountId: dto.accountId,
          channelId: savedChannel.id,
          userId: dto.userId,
          accessToken: dto.accessToken,
          expiresAt: dto.expiresAt,
        });
      }
    }

    return results;
  }
}

