import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ChannelSyncLogEntity } from "../entities/channel-sync-log.entity";
import { IChannelSyncLogRepository } from "./channel-sync-log.repository.interface";

@Injectable()
export class ChannelSyncLogRepository implements IChannelSyncLogRepository {
  constructor(
    @InjectRepository(ChannelSyncLogEntity)
    private readonly repo: Repository<ChannelSyncLogEntity>,
  ) {}

  async create(
    data: Partial<ChannelSyncLogEntity>,
  ): Promise<ChannelSyncLogEntity> {
    const entity = this.repo.create(data);
    return this.repo.save(entity);
  }

  async update(
    id: string,
    data: Partial<ChannelSyncLogEntity>,
  ): Promise<ChannelSyncLogEntity> {
    await this.repo.update(id, data);
    const updated = await this.repo.findOne({ where: { id } });
    if (!updated) {
      throw new Error(`ChannelSyncLog with id ${id} not found`);
    }
    return updated;
  }

  async findById(id: string): Promise<ChannelSyncLogEntity | null> {
    return this.repo.findOne({ where: { id } });
  }

  async findByChannelId(
    channelId: string,
    limit = 10,
  ): Promise<ChannelSyncLogEntity[]> {
    return this.repo.find({
      where: { channelId },
      order: { createdAt: "DESC" },
      take: limit,
      relations: ["channel"],
    });
  }

  async findByAccountId(
    accountId: string,
    limit = 50,
  ): Promise<ChannelSyncLogEntity[]> {
    // Business requirement: filter logs by account via channel linkage.
    // Different accounts can share a channel; users should see logs of channels they have access to.
    // Implementation: join channel -> account_channel and filter by account_channel.accountId
    return this.repo
      .createQueryBuilder("log")
      .leftJoinAndSelect("log.channel", "channel")
      .innerJoin("account_channel", "ac", "ac.channelId = log.channelId")
      .where("ac.accountId = :accountId", { accountId })
      .orderBy("log.createdAt", "DESC")
      .limit(limit)
      .getMany();
  }

  async getLatestByChannelId(
    channelId: string,
  ): Promise<ChannelSyncLogEntity | null> {
    return this.repo.findOne({
      where: { channelId },
      order: { createdAt: "DESC" },
    });
  }

  async findByStatus(status: string): Promise<ChannelSyncLogEntity[]> {
    return this.repo.find({
      where: { status: status as any },
      order: { createdAt: "DESC" },
    });
  }
}
