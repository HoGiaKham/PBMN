import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { FindOptionsWhere, Repository } from "typeorm";
import { BaseRepository } from "src/common/base/base.repository";
import { ConversationEntity } from "../entities/conversation.entity";
import { IConversationRepository } from "./conversation.repository.interface";

/**
 * TypeORM implementation của IConversationRepository
 * Kế thừa BaseRepository cho CRUD operations
 */
@Injectable()
export class ConversationRepository
  extends BaseRepository<ConversationEntity>
  implements IConversationRepository
{
  constructor(
    @InjectRepository(ConversationEntity)
    protected readonly repository: Repository<ConversationEntity>,
  ) {
    super(repository);
  }

  async findByIdWithRelations(id: number): Promise<ConversationEntity | null> {
    return this.repository
      .createQueryBuilder("conversation")
      .leftJoinAndSelect("conversation.channel", "channel")
      .leftJoinAndSelect("conversation.assignedUser", "assignedUser")
      .leftJoinAndSelect("conversation.assignedByUser", "assignedByUser")
      .where("conversation.id = :id", { id })
      .getOne();
  }

  async upsertByConditions(
    where: FindOptionsWhere<ConversationEntity>,
    payload: Partial<ConversationEntity>,
  ): Promise<ConversationEntity> {
    const existing = await this.repository.findOne({ where });

    if (existing) {
      const merged = this.repository.merge(existing, payload);
      return this.repository.save(merged);
    }

    const entity = this.repository.create({
      ...where,
      ...payload,
    } as ConversationEntity);

    return this.repository.save(entity);
  }
}
