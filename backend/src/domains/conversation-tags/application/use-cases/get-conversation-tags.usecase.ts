import { Inject, Injectable } from "@nestjs/common";
import { TagEntity } from "../../domain/entities/tag.entity";
import {
  IConversationTagPivotRepository,
  ConversationTagPivotRepositoryToken,
} from "../../domain/repositories/conversation-tag-pivot.repository.interface";

/**
 * Use case: Lấy tags của một conversation
 */
@Injectable()
export class GetConversationTagsUseCase {
  constructor(
    @Inject(ConversationTagPivotRepositoryToken)
    private readonly pivotRepository: IConversationTagPivotRepository,
  ) {}

  async execute(conversationId: string): Promise<TagEntity[]> {
    const pivots =
      await this.pivotRepository.findByConversationId(conversationId);
    return pivots.map((pivot) => pivot.tag);
  }
}
