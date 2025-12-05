import { Injectable } from "@nestjs/common"
import { InjectRepository } from "@nestjs/typeorm"
import { Repository } from "typeorm"
import { AccountChannel } from "../../entities/account-channel.entity"
import { User } from "src/domains/users/entities/user.entity"
import { AccountChannelRole } from "../../types/enums/account-channel-role.enum"

@Injectable()
export class FindUserOwnerChannelUseCase {
  constructor(
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
  ) {}

  /**
   * Tìm danh sách users có role owner trong channel
   * @param channelId ID của channel
   * @returns Danh sách users có isActive = true và có role ad_owner trong channel, null nếu không có
   */
  async execute(channelId: string): Promise<User[] | null> {
    // Query để tìm AccountChannel có:
    // - channelId khớp
    // - isActive = true
    // - roles chứa ad_owner
    const accountChannels = await this.accountChannelRepo
      .createQueryBuilder("ac")
      .leftJoinAndSelect("ac.user", "user")
      .where("ac.channelId = :channelId", { channelId })
      .andWhere("ac.isActive = :isActive", { isActive: true })
      .andWhere("ac.roles::jsonb ? :role", { role: AccountChannelRole.AD_OWNER })
      .getMany()

    // Nếu không có account channel nào thì return null
    if (accountChannels.length === 0) {
      return null
    }

    // Lọc và trả về danh sách users (loại bỏ duplicate nếu có)
    const users = accountChannels
      .map((ac) => ac.user)
      .filter((user): user is User => user !== null && user !== undefined)

    // Loại bỏ duplicate users dựa trên userId
    const uniqueUsers = Array.from(
      new Map(users.map((user) => [user.id, user])).values(),
    )

    return uniqueUsers.length > 0 ? uniqueUsers : null
  }
}

