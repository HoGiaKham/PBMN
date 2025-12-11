import { Inject, Injectable } from "@nestjs/common";
import { QuickReplyTemplateTopicRepositoryToken } from "src/shared/tokens/di.tokens";
import { IQuickReplyTemplateTopicRepository } from "../../../domain/repositories/quick-reply-template-topic.repository.interface";
import { QuickReplyTemplateTopicEntity } from "../../../domain/entities/quick-reply-template-topic.entity";

/**
 * Use case: Lấy topics theo nhiều channelIds
 */
@Injectable()
export class GetTopicsByChannelIdsUseCase {
  constructor(
    @Inject(QuickReplyTemplateTopicRepositoryToken)
    private readonly topicRepository: IQuickReplyTemplateTopicRepository,
  ) {}

  async execute(
    channelIds: string[],
  ): Promise<QuickReplyTemplateTopicEntity[]> {
    return this.topicRepository.findByChannelIds(channelIds);
  }
}
