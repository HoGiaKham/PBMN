import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CreateOrUpdateAdChannelDto } from "../dto/create-or-update-ad-channel.dto";
import { AdChannel } from "../../domain/entities/ad-channel.entity";
import { AccountAdChannel } from "../../domain/entities/account-ad-channel.entity";

/**
 * Use case: Tạo hoặc cập nhật nhiều ad channels
 */
@Injectable()
export class CreateOrUpdateAdChannelsUseCase {
  constructor(
    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,
    @InjectRepository(AccountAdChannel)
    private readonly accountAdChannelRepo: Repository<AccountAdChannel>,
  ) {}

  async execute(dtos: CreateOrUpdateAdChannelDto[]): Promise<AdChannel[]> {
    const results: AdChannel[] = [];

    for (const dto of dtos) {
      // 1. Tìm channel theo providerId + provider
      let channel = await this.adChannelRepo.findOne({
        where: {
          adProviderId: dto.adProviderId,
          provider: dto.provider,
        },
      });

      // 2. Tạo hoặc cập nhật channel
      if (channel) {
        channel = this.adChannelRepo.merge(channel, dto); // chỉ merge các field hợp lệ trong Channel
      } else {
        channel = this.adChannelRepo.create(dto); // dto phải chỉ chứa field thuộc về Channel
      }

      const savedChannel = await this.adChannelRepo.save(channel);
      results.push(savedChannel);

      // 3. Kiểm tra tồn tại của bản ghi account_channel
      const existingAccountChannel = await this.accountAdChannelRepo.findOne({
        where: {
          accountId: dto.accountId,
          adChannelId: savedChannel.id,
          userId: dto.userId,
        },
      });

      if (existingAccountChannel) {
        // Đã tồn tại → cập nhật accessToken nếu cần
        await this.accountAdChannelRepo.update(
          { id: existingAccountChannel.id },
          { accessToken: dto.accessToken },
        );
      } else {
        // Chưa tồn tại → insert mới
        await this.accountAdChannelRepo.insert({
          accountId: dto.accountId,
          adChannelId: savedChannel.id,
          userId: dto.userId,
          accessToken: dto.accessToken,
        });
      }
    }
    return results;
  }
}

