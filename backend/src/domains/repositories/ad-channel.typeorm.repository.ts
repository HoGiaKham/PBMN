import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { IAdChannelRepository } from "./ad-channel.repository.interface";
import { AdChannel } from "src/domains/channels/domain/entities/ad-channel.entity";
import { CreateOrUpdateAdChannelDto } from "src/domains/channels/application/dto/create-or-update-ad-channel.dto";

@Injectable()
export class AdChannelTypeOrmRepository implements IAdChannelRepository {
  constructor(
    @InjectRepository(AdChannel)
    private readonly repo: Repository<AdChannel>,
  ) {}

  async findAllByUser(
    userId: string,
    accountId?: string,
    isActive?: boolean,
  ): Promise<AdChannel[]> {
    const qb = this.repo
      .createQueryBuilder("adChannel")
      .innerJoinAndSelect(
        "adChannel.accountAdChannels",
        "acc",
        ` acc.userId = :userId 
          ${isActive !== undefined ? "AND acc.isActive = :isActive" : ""}
          ${accountId !== undefined ? "AND acc.accountId = :accountId" : ""}`,
        {
          userId,
          ...(isActive !== undefined ? { isActive } : {}),
          ...(accountId !== undefined ? { accountId } : {}),
        },
      )
      .leftJoin("ad_channel_workflows", "acw", "acw.adChannelId = adChannel.id")
      .leftJoin("workflows", "wf", "wf.id = acw.workflowId")
      .addSelect(["wf.id", "wf.name"])
      .orderBy("adChannel.createdAt", "DESC");

    return qb.getMany();
  }

  async findByIdForUser(
    channelId: string,
    userId: string,
  ): Promise<AdChannel | null> {
    const channel = await this.repo
      .createQueryBuilder("channel")
      .leftJoinAndSelect("channel.accountAdChannels", "acc")
      .where("channel.id = :channelId", { channelId })
      .andWhere("acc.userId = :userId", { userId })
      .getOne();
    return channel ?? null;
  }

  async findAllForWorkflow(
    workflowId: string,
    isActive?: boolean,
  ): Promise<AdChannel[]> {
    const qb = this.repo
      .createQueryBuilder("adChannel")
      .innerJoinAndSelect("adChannel.accountAdChannels", "acc")
      .innerJoin(
        "ad_channel_workflows",
        "acw",
        "acw.adChannelId = adChannel.id",
      )
      .andWhere("acw.workflowId = :workflowId", { workflowId });

    if (isActive !== undefined) {
      qb.andWhere("acc.isActive = :isActive", { isActive });
    }

    return qb.getMany();
  }

  async createOrUpdate(dto: CreateOrUpdateAdChannelDto): Promise<AdChannel> {
    let entity = await this.repo.findOne({
      where: { adProviderId: dto.adProviderId, provider: dto.provider },
    });

    if (entity) {
      entity = this.repo.merge(entity, dto);
    } else {
      entity = this.repo.create(dto);
    }

    return this.repo.save(entity);
  }
}
