import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Account } from "../../domain/entities/account.entity";

/**
 * Use case: Lấy danh sách tất cả accounts của user
 */
@Injectable()
export class GetAllAccountsUseCase {
  constructor(
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
  ) {}

  async execute(userId: string): Promise<Account[]> {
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
}
