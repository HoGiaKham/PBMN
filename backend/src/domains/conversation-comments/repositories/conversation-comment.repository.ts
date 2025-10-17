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
    return this.repository
      .createQueryBuilder("comment")
      .leftJoinAndSelect("comment.creator", "creator")
      .select([
        "comment",
        "creator.id",
        "creator.username",
        "creator.fullName",
      ])
      .where("comment.conversationId = :conversationId", { conversationId })
      .orderBy("comment.createdAt", "ASC")
      .getMany();
  }

  async deleteByConversationId(conversationId: number): Promise<number> {
    return this.deleteMany({ conversationId });
  }

  async createWithCreator(data: Partial<ConversationCommentEntity>): Promise<ConversationCommentEntity> {
    const comment = this.repository.create(data);
    const saved = await this.repository.save(comment);
    
    const result = await this.repository
      .createQueryBuilder("comment")
      .leftJoinAndSelect("comment.creator", "creator")
      .select([
        "comment",
        "creator.id",
        "creator.username",
        "creator.fullName",
      ])
      .where("comment.id = :id", { id: saved.id })
      .getOne();

    if (!result) {
      throw new Error("Failed to create comment with creator");
    }

    return result;
  }
}

