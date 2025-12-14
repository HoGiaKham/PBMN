import { AccountAdChannel } from "src/domains/channels/domain/entities/account-ad-channel.entity";

export { AccountAdChannelRepositoryToken } from "src/shared/tokens/di.tokens";

export interface IAccountAdChannelRepository {
  findByUserAccountChannel(
    userId: string,
    accountId: string,
    adChannelId: string,
  ): Promise<AccountAdChannel | null>;

  updateAccessToken(id: string, accessToken: string): Promise<void>;

  createMapping(
    userId: string,
    accountId: string,
    adChannelId: string,
    accessToken: string,
  ): Promise<void>;
}
