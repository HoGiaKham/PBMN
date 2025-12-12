import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";
import { Repository } from "typeorm";

/**
 * Use case: Lấy conversation theo PSID (Facebook user ID)
 */
@Injectable()
export class GetConversationByPsidUseCase {
  constructor(
    @InjectRepository(ConversationEntity)
    private readonly conversationRepo: Repository<ConversationEntity>,
  ) {}

  async execute(psid: string): Promise<ConversationEntity | null> {
    return this.conversationRepo.findOne({ where: { psid } });
  }
}
