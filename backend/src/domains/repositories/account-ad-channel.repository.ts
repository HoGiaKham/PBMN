import { AccountAdChannel } from "src/domains/channels/entities/account-ad-channel.entity";

export const AccountAdChannelRepositoryToken = Symbol(
  "IAccountAdChannelRepository",
);

export interface IAccountAdChannelRepository {
  findByUserAccountChannel(
    userId: number,
    accountId: number,
    adChannelId: number,
  ): Promise<AccountAdChannel | null>;

  updateAccessToken(id: number, accessToken: string): Promise<void>;

  createMapping(
    userId: number,
    accountId: number,
    adChannelId: number,
    accessToken: string,
  ): Promise<void>;
}
