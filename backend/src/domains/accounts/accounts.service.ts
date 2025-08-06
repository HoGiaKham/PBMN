import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { NotificationService } from "../notifications/notifications.service";
import { CreateOrUpdateAccountDto } from "./dto/create-or-update-account.dto";
import { AccountUser } from "./entities/account-user.entity";
import { Account } from "./entities/account.entity";

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
    @InjectRepository(AccountUser)
    private readonly accountUserRepo: Repository<AccountUser>,
    private readonly notificationService: NotificationService,
  ) { }

  async getAll(userId: number): Promise<Account[]> {

    this.notificationService.notifyUser(userId, {
      status: 'processing',
      type: 'show-message',
      message: 'Đang xử lý'
    });

    return await this.accountRepo
      .createQueryBuilder('account')
      .innerJoinAndSelect('account.accountUsers', 'accountUser', 'accountUser.userId = :userId', { userId })
      .orderBy('account.createdAt', 'DESC')
      .getMany();
  }

  async createOrUpdate(input: CreateOrUpdateAccountDto): Promise<Account> {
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
