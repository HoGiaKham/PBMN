import { AccountUser } from "../accounts/entities/account-user.entity";
import { Account } from "../accounts/entities/account.entity";
import { AccountAdChannel } from "../channels/entities/account-ad-channel.entity";

// account.repository.ts
export interface IAccountRepository {
  findByUser(userId: number): Promise<Account[]>;
  findAccountUser(
    userId: number,
    accountId: number,
  ): Promise<AccountUser | null>;
  upsertAccountUser(
    userId: number,
    accountId: number,
    tokens: any,
  ): Promise<AccountUser>;
  findChannelsForAccountUser(
    userId: number,
    accountId: number,
  ): Promise<AccountAdChannel[]>;
}
