import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { Account } from "../../domain/entities/account.entity";
import { AccountUser } from "../../domain/entities/account-user.entity";

/**
 * Use case: Lấy danh sách accounts kèm ad channels của user
 */
@Injectable()
export class GetAccountsWithAdChannelsByUserUseCase {
  constructor(
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
    @InjectRepository(AccountUser)
    private readonly accountUserRepo: Repository<AccountUser>,
  ) {}

  async execute(userId: string, isActive?: boolean): Promise<Account[]> {
    // Lấy danh sách account IDs mà user này có quyền truy cập
    const accountUsers = await this.accountUserRepo.find({
      where: { userId },
      select: ["accountId"],
    });
    const accountIds = accountUsers.map((au) => au.accountId);

    if (accountIds.length === 0) {
      return [];
    }

    // Query accounts đơn giản
    const accounts = await this.accountRepo.find({
      where: { id: In(accountIds) },
      order: { createdAt: "DESC" },
      relations: ["accountAdChannels", "accountAdChannels.adChannel"],
    });

    // Filter accountAdChannels theo userId và isActive (nếu có)
    accounts.forEach((account) => {
      account.accountAdChannels = account.accountAdChannels.filter((aac) => {
        if (aac.userId !== userId) return false;
        if (isActive !== undefined && aac.isActive !== isActive) return false;
        return true;
      });
    });

    return accounts;
  }
}
