import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { BaseRepository } from "src/common/base/base.repository";
import { ConversationTagPivotEntity } from "../entities/conversation-tag-pivot.entity";
import { IConversationTagPivotRepository } from "./conversation-tag-pivot.repository.interface";

/**
 * TypeORM implementation của IConversationTagPivotRepository
 */
@Injectable()
export class ConversationTagPivotRepository
  extends BaseRepository<ConversationTagPivotEntity>
  implements IConversationTagPivotRepository
{
  constructor(
    @InjectRepository(ConversationTagPivotEntity)
    protected readonly repository: Repository<ConversationTagPivotEntity>,
  ) {
    super(repository);
  }

  async findByConversationId(
    conversationId: number,
  ): Promise<ConversationTagPivotEntity[]> {
    return this.repository.find({
      where: { conversationId },
      relations: ["tag", "tag.creator", "assignedByUser"],
      select: {
        tag: {
          id: true,
          name: true,
          color: true,
          creator: {
            id: true,
            username: true,
            fullName: true,
          },
        },
        assignedByUser: {
          id: true,
          username: true,
          fullName: true,
        },
      },
      order: { createdAt: "ASC" },
    });
  }

  async findByConversationIdAndTagId(
    conversationId: number,
    tagId: number,
  ): Promise<ConversationTagPivotEntity | null> {
    return this.repository.findOne({
      where: { conversationId, tagId },
      relations: ["tag", "assignedByUser"],
      select: {
        tag: {
          id: true,
          name: true,
          color: true,
        },
        assignedByUser: {
          id: true,
          username: true,
          fullName: true,
        },
      },
    });
  }

  async deleteByConversationId(conversationId: number): Promise<number> {
    return this.deleteMany({ conversationId });
  }

  async deleteByConversationIdAndTagId(
    conversationId: number,
    tagId: number,
  ): Promise<boolean> {
    const result = await this.repository.delete({ conversationId, tagId });
    return (result.affected ?? 0) > 0;
  }
}
