import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Channel } from "../../domain/entities/channel.entity";

/**
 * Use case: Lấy tất cả channels của user với filter
 */
@Injectable()
export class GetAllChannelsUseCase {
  constructor(
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
  ) {}

  async execute(
    userId: string,
    accountId?: string,
    isActive?: boolean,
  ): Promise<Channel[]> {
    const queryBuilder = this.channelRepo
      .createQueryBuilder("channel")
      .innerJoinAndSelect(
        "channel.accountChannels",
        "accountChannel",
        ` accountChannel.userId = :userId
          ${isActive !== undefined ? "AND accountChannel.isActive = :isActive" : ""}
          ${accountId !== undefined ? "AND accountChannel.accountId = :accountId" : ""}
        `,
        {
          userId,
          ...(isActive !== undefined ? { isActive } : {}),
          ...(accountId !== undefined ? { accountId } : {}),
        },
      )
      .orderBy("channel.createdAt", "DESC");
    return await queryBuilder.getMany();
  }
}

