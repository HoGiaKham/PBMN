import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AccountAdChannel } from "src/domains/channels/domain/entities/account-ad-channel.entity";
import { Repository } from "typeorm";
import { IAccountAdChannelRepository } from "./account-ad-channel.repository";

@Injectable()
export class AccountAdChannelTypeOrmRepository
  implements IAccountAdChannelRepository
{
  constructor(
    @InjectRepository(AccountAdChannel)
    private readonly repo: Repository<AccountAdChannel>,
  ) {}

  findByUserAccountChannel(
    userId: string,
    accountId: string,
    adChannelId: string,
  ): Promise<AccountAdChannel | null> {
    return this.repo.findOne({
      where: { userId, accountId, adChannelId },
    });
  }

  async updateAccessToken(id: string, accessToken: string): Promise<void> {
    await this.repo.update({ id }, { accessToken });
  }

  async createMapping(
    userId: string,
    accountId: string,
    adChannelId: string,
    accessToken: string,
  ): Promise<void> {
    await this.repo.insert({
      userId,
      accountId,
      adChannelId,
      accessToken,
    });
  }
}
