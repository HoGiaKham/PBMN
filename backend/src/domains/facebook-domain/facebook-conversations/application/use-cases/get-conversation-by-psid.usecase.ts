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

  async execute(data: {
    conversationId?: string;
    psid?: string;
    channelId: string;
    conversationType?: "inbox" | "comment";
  }): Promise<ConversationEntity | null> {
    return this.conversationRepo.findOne({
      where: {
        channelId: data.channelId,
        ...(data.conversationId && { conversationId: data.conversationId }),
        ...(data.psid && { psid: data.psid }),
        ...(data.conversationType && {
          conversationType: data.conversationType,
        }),
      },
    });
  }
}
