import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ConversationEntity } from "../../domain/entities/conversation.entity";
import { ConversationRepositoryToken } from "src/shared/tokens/di.tokens";
import { IConversationRepository } from "../../domain/repositories/conversation.repository.interface";
import { ConversationAdClickEntity } from "src/domains/conversation-ad-clicks/entities/conversation-ad-click.entity";
import { ConversationWithAdClicks } from "../dtos/conversation-with-ad-clicks.dto";

/**
 * Use case: Lấy conversation theo ID với các thông tin liên quan
 */
@Injectable()
export class GetConversationByIdUseCase {
  constructor(
    @Inject(ConversationRepositoryToken)
    private readonly conversationRepository: IConversationRepository,
    @InjectRepository(ConversationAdClickEntity)
    private readonly adClickRepo: Repository<ConversationAdClickEntity>,
  ) {}

  async execute(id: string): Promise<ConversationWithAdClicks> {
    const conversation =
      await this.conversationRepository.findByIdWithRelations(id);

    if (!conversation) {
      throw new NotFoundException(`Conversation with id ${id} not found`);
    }

    // Lấy conversation ad clicks nếu có
    const adClicks = await this.adClickRepo.find({
      where: { psid: conversation.psid, channelId: conversation.channelId },
      order: { timestamp: "DESC" },
    });

    const conversationWithClicks = conversation as ConversationWithAdClicks;
    conversationWithClicks.adClicks =
      adClicks.length > 0 ? adClicks : undefined;

    return conversationWithClicks;
  }
}
