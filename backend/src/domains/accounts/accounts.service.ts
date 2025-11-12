import { HttpException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CreateOrUpdateAccountDto } from "./dto/create-or-update-account.dto";
import { AccountUser } from "./entities/account-user.entity";
import { Account } from "./entities/account.entity";
import { AccountChannel } from "../channels/entities/account-channel.entity";
import { AccountAdChannel } from "../channels/entities/account-ad-channel.entity";
import { HttpService } from "@nestjs/axios";

@Injectable()
export class AccountsService {
  constructor(
    private readonly http: HttpService,
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
    @InjectRepository(AccountUser)
    private readonly accountUserRepo: Repository<AccountUser>,
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
    @InjectRepository(AccountAdChannel)
    private readonly accountAdChannelRepo: Repository<AccountAdChannel>,
  ) {}

  async getAll(userId: number): Promise<Account[]> {
    return await this.accountRepo
      .createQueryBuilder("account")
      .innerJoinAndSelect(
        "account.accountUsers",
        "accountUser",
        "accountUser.user_id = :userId",
        {
          userId,
        },
      )
      .orderBy("account.created_at", "DESC")
      .getMany();
  }

  async getAccountsWithAdChannelsByUser(
    userId: number,
    isActive?: boolean,
  ): Promise<Account[]> {
    const qb = this.accountRepo
      .createQueryBuilder("account")
      // chỉ những account có user này
      .innerJoin("account.accountUsers", "au", "au.user_id = :userId", {
        userId,
      })
      // lấy pivot của chính user đó (để không lẫn người khác)
      // + chỉ lấy các pivot theo trạng thái isActive truyền vào
      .leftJoinAndSelect(
        "account.accountAdChannels",
        "aac",
        "aac.user_id = :userId AND aac.is_active = :isActive",
        { userId, isActive },
      )
      // lấy AdChannel từ pivot
      .leftJoinAndSelect("aac.adChannel", "ad")
      .orderBy("account.created_at", "DESC")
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

  /**
   * Đăng xuất một account cụ thể của user
   * - Update isActive = false cho AccountChannel và AccountAdChannel của account này
   * - Clear accessToken cho AccountUser của account này (vì AccountUser không có field isActive)
   *
   * @param userId - User ID cần đăng xuất
   * @param accountId - Account ID cần đăng xuất
   * @returns Số lượng records đã được update
   */
  async logout(
    userId: number,
    accountId: number,
  ): Promise<{
    accountChannelsUpdated: number;
    accountAdChannelsUpdated: number;
    accountUsersUpdated: number;
  }> {
    const accountUserRepo = await this.accountUserRepo.findOne({
      where: { userId, accountId },
      relations: ["account"],
    });
    if (!accountUserRepo) {
      throw new NotFoundException("accountUserRepo không tồn tại");
    }
    try {
      const url = `https://graph.facebook.com/v24.0/${accountUserRepo.account.providerAccountId}/permissions?access_token=${accountUserRepo.accessToken}`;
      console.log(url);

      const result = await this.http.axiosRef.delete(url);
      console.log(result);
    } catch (error) {
      console.log(error);

      throw new HttpException(error.response.data, error.response.status);
    }

    // // Update AccountChannel: set isActive = false (theo userId và accountId)
    // const accountChannelsResult = await this.accountChannelRepo.update(
    //   { userId, accountId },
    //   { isActive: false },
    // );

    // // Update AccountAdChannel: set isActive = false (theo userId và accountId)
    // const accountAdChannelsResult = await this.accountAdChannelRepo.update(
    //   { userId, accountId },
    //   { isActive: false },
    // );

    // // Update AccountUser: clear accessToken (theo userId và accountId)
    // // Sử dụng empty string thay vì null vì type là string (nullable: true trong DB nhưng type TS là string)
    // const accountUsersResult = await this.accountUserRepo.update(
    //   { userId, accountId },
    //   { accessToken: "" as any },
    // );

    return {
      accountChannelsUpdated: 0,
      accountAdChannelsUpdated: 0,
      accountUsersUpdated: 0,
    };
  }
}
