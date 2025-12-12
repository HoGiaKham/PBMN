import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";
import { Repository } from "typeorm";

/**
 * Use case: Lấy conversation theo ID
 */
@Injectable()
export class GetConversationByIdUseCase {
  constructor(
    @InjectRepository(ConversationEntity)
    private readonly conversationRepo: Repository<ConversationEntity>,
  ) {}

  async execute(id: string): Promise<ConversationEntity | null> {
    return this.conversationRepo.findOne({ where: { id } });
  }
}
