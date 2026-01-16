import { Inject, Injectable } from "@nestjs/common";
import { ConversationEntity } from "../../domain/entities/conversation.entity";
import { ConversationRepositoryToken } from "src/shared/tokens/di.tokens";
import { IConversationRepository } from "../../domain/repositories/conversation.repository.interface";
import { GetConversationsSearchDto } from "../dto/get-conversations-search.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { IConversationTagPivotRepository } from "src/domains/conversation-tags/domain/repositories/conversation-tag-pivot.repository.interface";
import { ConversationTagPivotRepositoryToken } from "src/shared/tokens/di.tokens";

/**
 * Use case: Tìm kiếm conversations với các filter
 */
@Injectable()
export class SearchConversationsUseCase {
  constructor(
    @Inject(ConversationRepositoryToken)
    private readonly conversationRepository: IConversationRepository,
    @Inject(ConversationTagPivotRepositoryToken)
    private readonly tagPivotRepository: IConversationTagPivotRepository,
  ) {}

  async execute(
    userId: string,
    query: GetConversationsSearchDto,
    timezone: string,
  ): Promise<PaginatedResult<ConversationEntity>> {
    const result = await this.conversationRepository.search(userId, query, timezone);

    // Enrich với tags
    const enrichedData = await this.enrichWithTags(result.data);

    return {
      ...result,
      data: enrichedData,
    };
  }

  /**
   * Enrich conversations với tags
   * Giữ entity instance, chỉ gán thêm property tags
   */
  private async enrichWithTags(
    conversations: ConversationEntity[],
  ): Promise<ConversationEntity[]> {
    return Promise.all(
      conversations.map(async (conv) => {
        const pivots = await this.tagPivotRepository.findByConversationId(
          conv.id,
        );
        const tags = pivots.map((pivot) => pivot.tag);
        // Gán trực tiếp vào entity instance thay vì spread để tránh mất entity metadata
        (conv as any).tags = tags;
        return conv;
      }),
    );
  }
}
