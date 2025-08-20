import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationService } from '../notifications/notifications.service';
import { CreateOrUpdateAccountDto } from './dto/create-or-update-account.dto';
import { AccountUser } from './entities/account-user.entity';
import { Account } from './entities/account.entity';

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
    @InjectRepository(AccountUser)
    private readonly accountUserRepo: Repository<AccountUser>,
    private readonly notificationService: NotificationService,
  ) {}

  async getAll(userId: number): Promise<Account[]> {
    return await this.accountRepo
      .createQueryBuilder('account')
      .innerJoinAndSelect(
        'account.accountUsers',
        'accountUser',
        'accountUser.userId = :userId',
        {
          userId,
        },
      )
      .orderBy('account.createdAt', 'DESC')
      .getMany();
  }

  async getAccountsWithAdChannelsByUser(
    userId: number,
    isActive?: boolean,
  ): Promise<Account[]> {
    const qb = this.accountRepo
      .createQueryBuilder('account')
      // chỉ những account có user này
      .innerJoin('account.accountUsers', 'au', 'au.userId = :userId', {
        userId,
      })
      // lấy pivot của chính user đó (để không lẫn người khác)
      // + chỉ lấy các pivot theo trạng thái isActive truyền vào
      .leftJoinAndSelect(
        'account.accountAdChannels',
        'aac',
        'aac.userId = :userId AND aac.isActive = :isActive',
        { userId, isActive },
      )
      // lấy AdChannel từ pivot
      .leftJoinAndSelect('aac.adChannel', 'ad')
      .orderBy('account.createdAt', 'DESC')
      .distinct(true);

    return qb.getMany();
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
