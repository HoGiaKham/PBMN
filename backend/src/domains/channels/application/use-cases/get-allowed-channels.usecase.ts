import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AccountChannel } from "../../domain/entities/account-channel.entity";
import { AllowedChannelDto } from "../dto/allowed-channel.dto";

/**
 * Use case: Lấy danh sách allowed channels cho user
 */
@Injectable()
export class GetAllowedChannelsUseCase {
  constructor(
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
  ) {}

  async execute(
    userId: string,
    accountId?: string,
    adChannelId?: string,
  ): Promise<AllowedChannelDto[]> {
    if (!accountId || !adChannelId) return [];

    const qb = this.accountChannelRepo
      .createQueryBuilder("ac")
      .innerJoinAndSelect("ac.channel", "ch")
      .where("ac.userId = :userId", { userId })
      .andWhere("ac.accountId = :accountId", { accountId })
      .andWhere("ac.isActive = :isActive", { isActive: true })
      .andWhere(
        `JSON_OVERLAPS(COALESCE(ac.tasks, JSON_ARRAY()), JSON_ARRAY('ADVERTISE','MANAGE'))`,
      );

    qb.select([
      "ch",
      "ac.id",
      "ac.accountId",
      "ac.isActive",
      "ac.tasks",
      "ac.businessId",
      "ac.businessName",
      "ac.accessToken",
      "ac.createdAt",
      "ac.updatedAt",
    ]);

    const links = await qb.getMany();

    return links.map((ac) => ({
      channel: ac.channel,
      accountChannel: {
        id: ac.id,
        accountId: ac.accountId,
        isActive: ac.isActive,
        tasks: ac.tasks,
        businessId: ac.businessId,
        businessName: ac.businessName,
        accessToken: ac.accessToken,
        createdAt: ac.createdAt,
        updatedAt: ac.updatedAt,
      },
    }));
  }
}

