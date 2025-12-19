import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AdChannel } from "../../domain/entities/ad-channel.entity";

/**
 * Use case: Lấy tất cả ad channels của user với filter
 */
@Injectable()
export class GetAllAdChannelsUseCase {
  constructor(
    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,
  ) {}

  async execute(
    userId: string,
    accountId?: string,
    isActive?: boolean,
  ): Promise<AdChannel[]> {
    const qb = this.adChannelRepo
      .createQueryBuilder("adChannel")
      .innerJoinAndSelect(
        "adChannel.accountAdChannels",
        "acc",
        ` acc.userId = :userId 
          ${isActive !== undefined ? "AND acc.isActive = :isActive" : ""}
          ${accountId !== undefined ? "AND acc.accountId = :accountId" : ""}
        `,
        {
          userId,
          ...(isActive !== undefined ? { isActive } : {}),
          ...(accountId !== undefined ? { accountId } : {}),
        },
      )
      .leftJoin(
        "ad_channel_workflows",
        "acw",
        "acw.ad_channel_id = adChannel.id",
      )
      .leftJoin("workflows", "wf", "wf.id = acw.workflow_id")
      .addSelect(["wf.id", "wf.name"])
      .orderBy("adChannel.createdAt", "DESC");

    return qb.getMany();
  }
}
