import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { FindOptionsWhere, Repository } from "typeorm";
import { QuickReplyTemplateEntity } from "../entities/quick-reply-template.entity";
import { IQuickReplyTemplateRepository } from "./quick-reply-template.repository.interface";

/**
 * TypeORM implementation của IQuickReplyTemplateRepository
 */
@Injectable()
export class QuickReplyTemplateRepository
  implements IQuickReplyTemplateRepository
{
  constructor(
    @InjectRepository(QuickReplyTemplateEntity)
    protected readonly repository: Repository<QuickReplyTemplateEntity>,
  ) {}

  async findByChannelId(
    channelId: string,
  ): Promise<QuickReplyTemplateEntity[]> {
    return this.repository
      .createQueryBuilder("template")
      .leftJoinAndSelect("template.messages", "messages")
      .leftJoinAndSelect("template.topic", "topic")
      .leftJoin("template.creator", "creator")
      .addSelect(["creator.id", "creator.username", "creator.fullName"])
      .leftJoin("template.updater", "updater")
      .addSelect(["updater.id", "updater.username", "updater.fullName"])
      .where("template.channelId = :channelId", { channelId })
      .andWhere("template.isActive = :isActive", { isActive: true })
      .orderBy("template.order", "ASC")
      .addOrderBy("template.createdAt", "DESC")
      .addOrderBy("messages.order", "ASC")
      .getMany();
  }

  async findByChannelIds(
    channelIds: string[],
  ): Promise<QuickReplyTemplateEntity[]> {
    if (channelIds.length === 0) {
      return [];
    }

    return this.repository
      .createQueryBuilder("template")
      .leftJoinAndSelect("template.messages", "messages")
      .leftJoinAndSelect("template.topic", "topic")
      .leftJoin("template.creator", "creator")
      .addSelect(["creator.id", "creator.username", "creator.fullName"])
      .leftJoin("template.updater", "updater")
      .addSelect(["updater.id", "updater.username", "updater.fullName"])
      .where("template.channelId IN (:...channelIds)", { channelIds })
      .andWhere("template.isActive = :isActive", { isActive: true })
      .orderBy("template.order", "ASC")
      .addOrderBy("template.createdAt", "DESC")
      .addOrderBy("messages.order", "ASC")
      .getMany();
  }

  async findByIdWithMessages(
    id: string,
  ): Promise<QuickReplyTemplateEntity | null> {
    return this.repository
      .createQueryBuilder("template")
      .leftJoinAndSelect("template.messages", "messages")
      .leftJoinAndSelect("template.topic", "topic")
      .leftJoin("template.creator", "creator")
      .addSelect(["creator.id", "creator.username", "creator.fullName"])
      .leftJoin("template.updater", "updater")
      .addSelect(["updater.id", "updater.username", "updater.fullName"])
      .where("template.id = :id", { id })
      .orderBy("messages.order", "ASC")
      .getOne();
  }

  async findByIdsWithMessages(
    ids: string[],
  ): Promise<QuickReplyTemplateEntity[]> {
    if (ids.length === 0) {
      return [];
    }

    return this.repository
      .createQueryBuilder("template")
      .leftJoinAndSelect("template.messages", "messages")
      .leftJoinAndSelect("template.topic", "topic")
      .leftJoin("template.creator", "creator")
      .addSelect(["creator.id", "creator.username", "creator.fullName"])
      .leftJoin("template.updater", "updater")
      .addSelect(["updater.id", "updater.username", "updater.fullName"])
      .where("template.id IN (:...ids)", { ids })
      .orderBy("messages.order", "ASC")
      .getMany();
  }

  // Override methods để sử dụng string ID
  async findById(id: string): Promise<QuickReplyTemplateEntity | null> {
    return this.repository
      .createQueryBuilder("template")
      .leftJoin("template.creator", "creator")
      .addSelect(["creator.id", "creator.username", "creator.fullName"])
      .leftJoin("template.updater", "updater")
      .addSelect(["updater.id", "updater.username", "updater.fullName"])
      .where("template.id = :id", { id })
      .getOne();
  }

  async update(
    id: string,
    data: Partial<QuickReplyTemplateEntity>,
  ): Promise<void> {
    await this.repository.update(id, data);
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.repository.delete(id);
    return (result.affected ?? 0) > 0;
  }

  // Implement remaining base repository methods
  async findAll(): Promise<QuickReplyTemplateEntity[]> {
    return this.repository
      .createQueryBuilder("template")
      .leftJoinAndSelect("template.messages", "messages")
      .leftJoin("template.creator", "creator")
      .addSelect(["creator.id", "creator.username", "creator.fullName"])
      .leftJoin("template.updater", "updater")
      .addSelect(["updater.id", "updater.username", "updater.fullName"])
      .orderBy("messages.order", "ASC")
      .getMany();
  }

  async create(
    data: Partial<QuickReplyTemplateEntity>,
  ): Promise<QuickReplyTemplateEntity> {
    return this.repository.save(data);
  }

  async findOne(
    where: FindOptionsWhere<QuickReplyTemplateEntity>,
  ): Promise<QuickReplyTemplateEntity | null> {
    return this.repository.findOne({ where });
  }

  async findMany(
    where: FindOptionsWhere<QuickReplyTemplateEntity>,
  ): Promise<QuickReplyTemplateEntity[]> {
    return this.repository.find({ where });
  }

  async upsert(
    data: Partial<QuickReplyTemplateEntity>,
    conflictPaths: string[],
  ): Promise<void> {
    await this.repository.upsert(data, conflictPaths);
  }

  async deleteMany(
    where: FindOptionsWhere<QuickReplyTemplateEntity>,
  ): Promise<number> {
    const result = await this.repository.delete(where);
    return result.affected ?? 0;
  }

  async count(
    where?: FindOptionsWhere<QuickReplyTemplateEntity>,
  ): Promise<number> {
    return this.repository.count({ where });
  }

  async exists(
    where: FindOptionsWhere<QuickReplyTemplateEntity>,
  ): Promise<boolean> {
    const count = await this.repository.count({ where });
    return count > 0;
  }

  async deleteByChannelId(channelId: string): Promise<void> {
    await this.repository.delete({ channelId });
  }

  async bulkDelete(ids: string[]): Promise<void> {
    if (ids.length === 0) {
      return;
    }
    await this.repository.delete(ids);
  }

  async getMaxOrderByChannelId(channelId: string): Promise<number> {
    const result = await this.repository
      .createQueryBuilder("template")
      .select("MAX(template.order)", "maxOrder")
      .where("template.channelId = :channelId", { channelId })
      .getRawOne();

    return result?.maxOrder ?? 0;
  }

  async save(
    entity: QuickReplyTemplateEntity,
  ): Promise<QuickReplyTemplateEntity> {
    return this.repository.save(entity);
  }
}

