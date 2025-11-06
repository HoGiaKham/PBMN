import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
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
}
