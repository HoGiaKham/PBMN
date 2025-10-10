import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { BaseRepository } from "src/common/base/base.repository";
import { ConversationCommentEntity } from "../entities/conversation-comment.entity";
import { IConversationCommentRepository } from "./conversation-comment.repository.interface";

/**
 * TypeORM implementation của IConversationCommentRepository
 * Kế thừa BaseRepository cho CRUD operations
 */
@Injectable()
export class ConversationCommentRepository
  extends BaseRepository<ConversationCommentEntity>
  implements IConversationCommentRepository
{
  constructor(
    @InjectRepository(ConversationCommentEntity)
    protected readonly repository: Repository<ConversationCommentEntity>,
  ) {
    super(repository);
  }

  async findByConversationId(conversationId: number): Promise<ConversationCommentEntity[]> {
    return this.repository.find({
      where: { conversationId },
      relations: ["creator"],
      order: { createdAt: "ASC" },
    });
  }

  async deleteByConversationId(conversationId: number): Promise<number> {
    return this.deleteMany({ conversationId });
  }
}

