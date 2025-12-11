import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { FindOptionsWhere, In, Repository } from "typeorm";
import { QuickReplyTemplateTopicEntity } from "../entities/quick-reply-template-topic.entity";
import { IQuickReplyTemplateTopicRepository } from "./quick-reply-template-topic.repository.interface";

/**
 * TypeORM implementation của IQuickReplyTemplateTopicRepository
 */
@Injectable()
export class QuickReplyTemplateTopicRepository
  implements IQuickReplyTemplateTopicRepository
{
  constructor(
    @InjectRepository(QuickReplyTemplateTopicEntity)
    protected readonly repository: Repository<QuickReplyTemplateTopicEntity>,
  ) {}

  // Override methods để sử dụng string ID
  async findById(id: string): Promise<QuickReplyTemplateTopicEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ["creator"],
      select: {
        creator: {
          id: true,
          username: true,
          fullName: true,
        },
      },
    });
  }

  async update(
    id: string,
    data: Partial<QuickReplyTemplateTopicEntity>,
  ): Promise<void> {
    await this.repository.update(id, data);
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.repository.delete(id);
    return (result.affected ?? 0) > 0;
  }

  async findByNameAndChannelId(
    name: string,
    channelId: string,
  ): Promise<QuickReplyTemplateTopicEntity | null> {
    return this.repository.findOne({
      where: { name, channelId },
      relations: ["creator"],
      select: {
        creator: {
          id: true,
          username: true,
          fullName: true,
        },
      },
    });
  }

  async findByChannelId(
    channelId: string,
  ): Promise<QuickReplyTemplateTopicEntity[]> {
    return this.repository.find({
      where: { channelId },
      relations: ["creator"],
      select: {
        creator: {
          id: true,
          username: true,
          fullName: true,
        },
      },
      order: { createdAt: "DESC" },
    });
  }

  async findByChannelIds(
    channelIds: string[],
  ): Promise<QuickReplyTemplateTopicEntity[]> {
    if (channelIds.length === 0) {
      return [];
    }

    return this.repository.find({
      where: { channelId: In(channelIds) },
      relations: ["creator"],
      select: {
        creator: {
          id: true,
          username: true,
          fullName: true,
        },
      },
      order: { createdAt: "DESC" },
    });
  }

  // Implement remaining base repository methods
  async findAll(): Promise<QuickReplyTemplateTopicEntity[]> {
    return this.repository.find({
      relations: ["creator"],
      order: { createdAt: "DESC" },
    });
  }

  async create(
    data: Partial<QuickReplyTemplateTopicEntity>,
  ): Promise<QuickReplyTemplateTopicEntity> {
    return this.repository.save(data);
  }

  async findOne(
    where: FindOptionsWhere<QuickReplyTemplateTopicEntity>,
  ): Promise<QuickReplyTemplateTopicEntity | null> {
    return this.repository.findOne({ where });
  }

  async findMany(
    where: FindOptionsWhere<QuickReplyTemplateTopicEntity>,
  ): Promise<QuickReplyTemplateTopicEntity[]> {
    return this.repository.find({ where });
  }

  async upsert(
    data: Partial<QuickReplyTemplateTopicEntity>,
    conflictPaths: string[],
  ): Promise<void> {
    await this.repository.upsert(data, conflictPaths);
  }

  async deleteMany(
    where: FindOptionsWhere<QuickReplyTemplateTopicEntity>,
  ): Promise<number> {
    const result = await this.repository.delete(where);
    return result.affected ?? 0;
  }

  async count(
    where?: FindOptionsWhere<QuickReplyTemplateTopicEntity>,
  ): Promise<number> {
    return this.repository.count({ where });
  }

  async exists(
    where: FindOptionsWhere<QuickReplyTemplateTopicEntity>,
  ): Promise<boolean> {
    const count = await this.repository.count({ where });
    return count > 0;
  }

  async bulkCreate(
    data: Partial<QuickReplyTemplateTopicEntity>[],
  ): Promise<QuickReplyTemplateTopicEntity[]> {
    if (data.length === 0) {
      return [];
    }
    return this.repository.save(data);
  }

  async save(
    entity: QuickReplyTemplateTopicEntity,
  ): Promise<QuickReplyTemplateTopicEntity> {
    return this.repository.save(entity);
  }
}

