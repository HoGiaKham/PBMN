import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AdChannel } from "../../domain/entities/ad-channel.entity";

/**
 * Use case: Lấy tất cả ad channels không filter theo userId
 */
@Injectable()
export class GetAllAdChannelsWithoutUserFilterUseCase {
  constructor(
    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,
  ) {}

  async execute(
    accountId?: string,
    isActive?: boolean,
  ): Promise<AdChannel[]> {
    const qb = this.adChannelRepo
      .createQueryBuilder("adChannel")
      .leftJoinAndSelect("adChannel.accountAdChannels", "acc");

    if (isActive !== undefined) {
      qb.andWhere("acc.isActive = :isActive", { isActive });
    }

    if (accountId !== undefined) {
      qb.andWhere("acc.accountId = :accountId", { accountId });
    }

    qb.orderBy("adChannel.createdAt", "DESC");

    return qb.getMany();
  }
}

