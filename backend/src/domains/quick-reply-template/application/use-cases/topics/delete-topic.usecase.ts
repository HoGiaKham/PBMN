import { Inject, Injectable } from "@nestjs/common";
import { QuickReplyTemplateTopicRepositoryToken } from "src/shared/tokens/di.tokens";
import { IQuickReplyTemplateTopicRepository } from "../../../domain/repositories/quick-reply-template-topic.repository.interface";
import { ResourceNotFoundException } from "src/common/exceptions";

/**
 * Use case: Xóa topic (SET NULL cho templates thuộc topic này)
 */
@Injectable()
export class DeleteTopicUseCase {
  constructor(
    @Inject(QuickReplyTemplateTopicRepositoryToken)
    private readonly topicRepository: IQuickReplyTemplateTopicRepository,
  ) {}

  async execute(id: string): Promise<void> {
    const topic = await this.topicRepository.findById(id);
    if (!topic) {
      throw new ResourceNotFoundException("Topic", id);
    }

    // TypeORM sẽ tự động SET NULL cho topicId trong templates do onDelete: "SET NULL"
    // @ts-ignore - Interface đã được override để sử dụng string ID
    await this.topicRepository.delete(id);
  }
}

