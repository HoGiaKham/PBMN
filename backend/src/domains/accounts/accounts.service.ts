import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { Repository } from "typeorm";
import { CreateOrUpdateAccountDto } from "./dto/create-or-update-account.dto";
import { Account } from "./entities/account.entity";

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
    private readonly notificationGateway: NotificationGateway,
  ) { }

  async getAll(userId: number): Promise<Account[]> {
    return this.accountRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async createOrUpdate(input: CreateOrUpdateAccountDto): Promise<Account> {
    const { userId, provider, providerAccountId } = input;

    let account = await this.accountRepo.findOne({
      where: { userId, provider, providerAccountId },
    });

    if (!account) {
      account = this.accountRepo.create(input);
    } else {
      account.accessToken = input.accessToken;
      account.expiresAt = input.expiresAt;
      account.providerAccountName = input.providerAccountName;
      account.providerAccountEmail = input.providerAccountEmail;
      account.providerAccountAvatarUrl = input.providerAccountAvatarUrl;
    }

    return await this.accountRepo.save(account);
  }
}
