import { Inject, Injectable } from "@nestjs/common";
import { ResourceNotFoundException } from "src/common/exceptions";
import { GetAccessTokenForUserChannelUseCase } from "src/domains/channels/application/use-cases/get-access-token-for-user-channel.usecase";
import { IConversationRepository } from "src/domains/conversation/domain/repositories/conversation.repository.interface";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { ConversationRepositoryToken } from "src/shared/tokens/di.tokens";
import { SyncConversationMessagesUseCase } from "./sync-conversation-messages.usecase";

/**
 * Use case: Đồng bộ messages từ Facebook (API endpoint public cho user)
 * Wrapper cho SyncConversationMessagesUseCase với auth check
 */
@Injectable()
export class SyncMessagesFromFacebookUseCase {
  constructor(
    @Inject(ConversationRepositoryToken)
    private readonly conversationRepository: IConversationRepository,
    private readonly getAccessTokenForUserChannelUseCase: GetAccessTokenForUserChannelUseCase,
    private readonly syncConversationMessagesUseCase: SyncConversationMessagesUseCase,
  ) {}

  async execute(userId: string, conversationId: string): Promise<HttpResult> {
    const conv =
      await this.conversationRepository.findByIdWithRelations(conversationId);

    if (!conv) {
      throw new ResourceNotFoundException("Conversation", conversationId);
    }

    const pageAccessToken =
      await this.getAccessTokenForUserChannelUseCase.execute(
        userId,
        conv.channelId,
      );

    // Tái sử dụng use case sync internal
    const { synced } = await this.syncConversationMessagesUseCase.execute(
      conv,
      conv.conversationId,
      pageAccessToken,
    );

    return {
      success: true,
      data: { synced },
      message: "Tất cả tin nhắn đã được đồng bộ thành công",
    };
  }
}
