import { HttpService } from "@nestjs/axios";
import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AccountAdChannel } from "src/domains/channels/domain/entities/account-ad-channel.entity";
import { AccountChannel } from "src/domains/channels/domain/entities/account-channel.entity";
import { Repository } from "typeorm";
import { AccountUser } from "../../domain/entities/account-user.entity";

/**
 * Use case: Đăng xuất một account cụ thể của user
 * - Gọi Facebook API để revoke permissions
 * - Update isActive = false cho AccountChannel và AccountAdChannel của account này
 * - Clear accessToken cho AccountUser của account này
 */
@Injectable()
export class LogoutAccountUseCase {
  constructor(
    private readonly http: HttpService,
    @InjectRepository(AccountUser)
    private readonly accountUserRepo: Repository<AccountUser>,
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
    @InjectRepository(AccountAdChannel)
    private readonly accountAdChannelRepo: Repository<AccountAdChannel>,
  ) { }

  async execute(
    userId: string,
    accountId: string,
  ): Promise<{
    accountChannelsUpdated: number;
    accountAdChannelsUpdated: number;
    accountUsersUpdated: number;
  }> {
    const accountUser = await this.accountUserRepo.findOne({
      where: { userId, accountId },
      relations: ["account"],
    });

    if (!accountUser) {
      throw new NotFoundException("accountUser không tồn tại");
    }

    try {
      const url = `https://graph.facebook.com/v24.0/${accountUser.account.providerAccountId}/permissions?access_token=${accountUser.accessToken}`;
      await this.http.axiosRef.delete(url);
    } catch (error) {
      // throw new HttpException(error.response.data, error.response.status);
      console.log(error);
    }

    // Update AccountChannel: set isActive = false (theo userId và accountId)
    await this.accountChannelRepo.update(
      { userId, accountId },
      { isActive: false },
    );

    // Update AccountAdChannel: set isActive = false (theo userId và accountId)
    await this.accountAdChannelRepo.update(
      { userId, accountId },
      { isActive: false },
    );

    // Update AccountUser: clear accessToken (theo userId và accountId)
    // Sử dụng empty string thay vì null vì type là string (nullable: true trong DB nhưng type TS là string)
    await this.accountUserRepo.update(
      { userId, accountId },
      { accessToken: "" as any },
    );

    return {
      accountChannelsUpdated: 0,
      accountAdChannelsUpdated: 0,
      accountUsersUpdated: 0,
    };
  }
}
