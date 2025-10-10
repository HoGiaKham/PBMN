import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { BaseRepository } from "src/common/base/base.repository";
import { ConversationTagEntity } from "../entities/conversation-tag.entity";
import { IConversationTagRepository } from "./conversation-tag.repository.interface";

/**
 * TypeORM implementation của IConversationTagRepository
 * Kế thừa BaseRepository cho CRUD operations
 */
@Injectable()
export class ConversationTagRepository
  extends BaseRepository<ConversationTagEntity>
  implements IConversationTagRepository
{
  constructor(
    @InjectRepository(ConversationTagEntity)
    protected readonly repository: Repository<ConversationTagEntity>,
  ) {
    super(repository);
  }

  async findByConversationId(conversationId: number): Promise<ConversationTagEntity[]> {
    return this.repository.find({
      where: { conversationId },
      relations: ["creator"],
      order: { createdAt: "ASC" },
    });
  }

  async findByConversationIdAndName(
    conversationId: number,
    tagName: string,
  ): Promise<ConversationTagEntity | null> {
    return this.repository.findOne({
      where: { conversationId, tagName },
      relations: ["creator"],
    });
  }

  async deleteByConversationId(conversationId: number): Promise<number> {
    return this.deleteMany({ conversationId });
  }
}

