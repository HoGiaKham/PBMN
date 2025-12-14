import { AccountUser } from "../accounts/entities/account-user.entity";
import { Account } from "../accounts/entities/account.entity";
import { AccountAdChannel } from "../channels/domain/entities/account-ad-channel.entity";

// account.repository.ts
export interface IAccountRepository {
  findByUser(userId: string): Promise<Account[]>;
  findAccountUser(
    userId: string,
    accountId: string,
  ): Promise<AccountUser | null>;
  upsertAccountUser(
    userId: string,
    accountId: string,
    tokens: any,
  ): Promise<AccountUser>;
  findChannelsForAccountUser(
    userId: string,
    accountId: string,
  ): Promise<AccountAdChannel[]>;
}
