import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AccountChannel } from "../../domain/entities/account-channel.entity";

/**
 * Use case: Lấy access token cho user channel
 */
@Injectable()
export class GetAccessTokenForUserChannelUseCase {
  constructor(
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
  ) {}

  async execute(userId: string, channelId: string): Promise<string> {
    const record = await this.accountChannelRepo.findOne({
      where: {
        userId,
        channelId,
        isActive: true,
      },
    });

    if (!record || !record.accessToken) {
      throw new NotFoundException("Không tìm thấy accessToken hợp lệ cho user");
    }

    return record.accessToken;
  }
}

