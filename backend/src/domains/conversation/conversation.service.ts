import { Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ResourceNotFoundException } from "src/common/exceptions";
import { ConversationEntity } from "./entities/conversation.entity";
import { IConversationRepository } from "./repositories/conversation.repository.interface";
import { ConversationRepositoryToken } from "src/shared/tokens/di.tokens";
import { ConversationAdClickEntity } from "../conversation-ad-clicks/entities/conversation-ad-click.entity";

export interface ConversationWithAdClicks extends ConversationEntity {
  adClicks?: ConversationAdClickEntity[];
}

/**
 * Service quản lý conversations
 */
@Injectable()
export class ConversationService {
  constructor(
    @Inject(ConversationRepositoryToken)
    private readonly conversationRepository: IConversationRepository,
    @InjectRepository(ConversationAdClickEntity)
    private readonly adClickRepo: Repository<ConversationAdClickEntity>,
  ) {}

  /**
   * Lấy conversation theo ID với các thông tin liên quan (ví dụ: conversation_ad_click)
   */
  async getById(id: string): Promise<ConversationWithAdClicks> {
    const conversation =
      await this.conversationRepository.findByIdWithRelations(id);

    if (!conversation) {
      throw new ResourceNotFoundException("Conversation", id);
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
