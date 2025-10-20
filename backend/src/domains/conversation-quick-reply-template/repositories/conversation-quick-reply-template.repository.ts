import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { FindOptionsWhere, Repository } from "typeorm";
import { ConversationQuickReplyTemplateEntity } from "../entities/conversation-quick-reply-template.entity";
import { IConversationQuickReplyTemplateRepository } from "./conversation-quick-reply-template.repository.interface";

/**
 * TypeORM implementation của IConversationQuickReplyTemplateRepository
 */
@Injectable()
export class ConversationQuickReplyTemplateRepository
  implements IConversationQuickReplyTemplateRepository
{
  constructor(
    @InjectRepository(ConversationQuickReplyTemplateEntity)
    protected readonly repository: Repository<ConversationQuickReplyTemplateEntity>,
  ) {}

  async findAllByUserId(userId: number): Promise<ConversationQuickReplyTemplateEntity[]> {
    return this.repository
      .createQueryBuilder('template')
      .leftJoinAndSelect('template.messages', 'messages')
      .leftJoin('template.creator', 'creator')
      .addSelect(['creator.id', 'creator.username', 'creator.fullName'])
      .leftJoin('template.updater', 'updater')
      .addSelect(['updater.id', 'updater.username', 'updater.fullName'])
      .where('template.createdBy = :userId', { userId })
      .andWhere('template.isActive = :isActive', { isActive: true })
      .orderBy('template.order', 'ASC')
      .addOrderBy('template.createdAt', 'DESC')
      .getMany();
  }

  async findByIdWithMessages(id: string): Promise<ConversationQuickReplyTemplateEntity | null> {
    return this.repository
      .createQueryBuilder('template')
      .leftJoinAndSelect('template.messages', 'messages')
      .leftJoin('template.creator', 'creator')
      .addSelect(['creator.id', 'creator.username', 'creator.fullName'])
      .leftJoin('template.updater', 'updater')
      .addSelect(['updater.id', 'updater.username', 'updater.fullName'])
      .where('template.id = :id', { id })
      .orderBy('messages.order', 'ASC')
      .getOne();
  }

  // Override methods để sử dụng string ID
  async findById(id: string): Promise<ConversationQuickReplyTemplateEntity | null> {
    return this.repository
      .createQueryBuilder('template')
      .leftJoin('template.creator', 'creator')
      .addSelect(['creator.id', 'creator.username', 'creator.fullName'])
      .leftJoin('template.updater', 'updater')
      .addSelect(['updater.id', 'updater.username', 'updater.fullName'])
      .where('template.id = :id', { id })
      .getOne();
  }

  async update(id: string, data: Partial<ConversationQuickReplyTemplateEntity>): Promise<void> {
    await this.repository.update(id, data);
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.repository.delete(id);
    return (result.affected ?? 0) > 0;
  }

  // Implement remaining base repository methods
  async findAll(): Promise<ConversationQuickReplyTemplateEntity[]> {
    return this.repository
      .createQueryBuilder('template')
      .leftJoinAndSelect('template.messages', 'messages')
      .leftJoin('template.creator', 'creator')
      .addSelect(['creator.id', 'creator.username', 'creator.fullName'])
      .leftJoin('template.updater', 'updater')
      .addSelect(['updater.id', 'updater.username', 'updater.fullName'])
      .orderBy('messages.order', 'ASC')
      .getMany();
  }

  async create(data: Partial<ConversationQuickReplyTemplateEntity>): Promise<ConversationQuickReplyTemplateEntity> {
    return this.repository.save(data);
  }

  async findOne(where: FindOptionsWhere<ConversationQuickReplyTemplateEntity>): Promise<ConversationQuickReplyTemplateEntity | null> {
    return this.repository.findOne({ where });
  }

  async findMany(where: FindOptionsWhere<ConversationQuickReplyTemplateEntity>): Promise<ConversationQuickReplyTemplateEntity[]> {
    return this.repository.find({ where });
  }

  async upsert(data: Partial<ConversationQuickReplyTemplateEntity>, conflictPaths: string[]): Promise<void> {
    await this.repository.upsert(data, conflictPaths);
  }

  async deleteMany(where: FindOptionsWhere<ConversationQuickReplyTemplateEntity>): Promise<number> {
    const result = await this.repository.delete(where);
    return result.affected ?? 0;
  }

  async count(where?: FindOptionsWhere<ConversationQuickReplyTemplateEntity>): Promise<number> {
    return this.repository.count({ where });
  }

  async exists(where: FindOptionsWhere<ConversationQuickReplyTemplateEntity>): Promise<boolean> {
    const count = await this.repository.count({ where });
    return count > 0;
  }
}
