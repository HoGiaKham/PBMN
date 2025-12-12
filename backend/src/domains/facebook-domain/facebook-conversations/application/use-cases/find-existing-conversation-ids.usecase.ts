import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";
import { In, Repository } from "typeorm";

/**
 * Use case: Tìm các conversation IDs đã tồn tại trong database
 */
@Injectable()
export class FindExistingConversationIdsUseCase {
  constructor(
    @InjectRepository(ConversationEntity)
    private readonly conversationRepo: Repository<ConversationEntity>,
  ) {}

  async execute(
    conversationIds: string[],
    channelId: string,
  ): Promise<string[]> {
    if (!conversationIds.length) {
      return [];
    }

    const existing = await this.conversationRepo.find({
      select: ["conversationId"],
      where: {
        channelId,
        conversationId: In(conversationIds),
      },
    });

    return existing.map((conv) => conv.conversationId);
  }
}
