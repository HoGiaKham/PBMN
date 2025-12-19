import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Account } from "../../domain/entities/account.entity";
import { AccountUser } from "../../domain/entities/account-user.entity";
import { CreateOrUpdateAccountDto } from "../dto/create-or-update-account.dto";

/**
 * Use case: Tạo mới hoặc cập nhật account
 */
@Injectable()
export class CreateOrUpdateAccountUseCase {
  constructor(
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
    @InjectRepository(AccountUser)
    private readonly accountUserRepo: Repository<AccountUser>,
  ) {}

  async execute(input: CreateOrUpdateAccountDto): Promise<Account> {
    const {
      userId,
      provider,
      providerAccountId,
      providerAccountName,
      providerAccountEmail,
      providerAccountAvatarUrl,
      accessToken,
      expiresAt,
    } = input;

    // Tìm account dựa trên provider và providerAccountId (không theo userId nữa)
    let account = await this.accountRepo.findOne({
      where: { provider, providerAccountId },
    });

    if (!account) {
      // Tạo mới account
      account = this.accountRepo.create({
        provider,
        providerAccountId,
        providerAccountName,
        providerAccountEmail,
        providerAccountAvatarUrl,
      });

      account = await this.accountRepo.save(account);
    } else {
      // Cập nhật thông tin account nếu cần
      account.providerAccountName = providerAccountName;
      account.providerAccountEmail = providerAccountEmail;
      account.providerAccountAvatarUrl = providerAccountAvatarUrl;
      account.updatedAt = new Date();
      await this.accountRepo.save(account);
    }

    // Kiểm tra hoặc tạo mới bản ghi trong bảng trung gian AccountUser
    let accountUser = await this.accountUserRepo.findOne({
      where: { userId, accountId: account.id },
    });

    if (!accountUser) {
      accountUser = this.accountUserRepo.create({
        userId,
        accountId: account.id,
        accessToken,
        expiresAt,
      });
    } else {
      // Cập nhật token nếu đã có
      accountUser.accessToken = accessToken;
      accountUser.expiresAt = expiresAt;
    }

    await this.accountUserRepo.save(accountUser);

    return account;
  }
}
