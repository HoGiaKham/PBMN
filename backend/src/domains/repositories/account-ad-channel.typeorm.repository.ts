import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AccountAdChannel } from "src/domains/channels/entities/account-ad-channel.entity";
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
    userId: number,
    accountId: number,
    adChannelId: number,
  ): Promise<AccountAdChannel | null> {
    return this.repo.findOne({
      where: { userId, accountId, adChannelId },
    });
  }

  async updateAccessToken(id: number, accessToken: string): Promise<void> {
    await this.repo.update({ id }, { accessToken });
  }

  async createMapping(
    userId: number,
    accountId: number,
    adChannelId: number,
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
