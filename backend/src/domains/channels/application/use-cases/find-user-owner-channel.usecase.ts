import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AccountChannel } from "../../domain/entities/account-channel.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { AccountChannelRole } from "../../types/enums/account-channel-role.enum";

@Injectable()
export class FindUserOwnerChannelUseCase {
  constructor(
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
  ) {}

  /**
   * Tìm user có role owner trong channel
   * @param channelId ID của channel
   * @returns User có isActive = true và có role ad_owner trong channel, null nếu không có
   */
  async execute(channelId: string): Promise<User | null> {
    // Query để tìm AccountChannel có:
    // - channelId khớp
    // - isActive = true
    // - roles chứa ad_owner (roles là mảng JSONB, dùng @> để kiểm tra contains)
    const accountChannel = await this.accountChannelRepo
      .createQueryBuilder("ac")
      .leftJoinAndSelect("ac.user", "user")
      .where("ac.channelId = :channelId", { channelId })
      .andWhere("ac.isActive = :isActive", { isActive: true })
      .andWhere("ac.roles::jsonb @> :roleArray::jsonb", {
        roleArray: JSON.stringify([AccountChannelRole.AD_OWNER]),
      })
      .getOne();

    // Nếu không có account channel hoặc không có user thì return null
    if (!accountChannel || !accountChannel.user) {
      return null;
    }

    return accountChannel.user;
  }
}
