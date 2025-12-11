import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { QuickReplyTemplateTopicRepositoryToken } from "src/shared/tokens/di.tokens";
import { IQuickReplyTemplateTopicRepository } from "../../../domain/repositories/quick-reply-template-topic.repository.interface";
import { QuickReplyTemplateTopicEntity } from "../../../domain/entities/quick-reply-template-topic.entity";
import { CreateTopicDto } from "../../dto/create-topic.dto";

/**
 * Use case: Tạo topic mới
 */
@Injectable()
export class CreateTopicUseCase {
  constructor(
    @Inject(QuickReplyTemplateTopicRepositoryToken)
    private readonly topicRepository: IQuickReplyTemplateTopicRepository,
  ) {}

  async execute(
    userId: string,
    dto: CreateTopicDto,
  ): Promise<QuickReplyTemplateTopicEntity> {
    const existingTopic = await this.topicRepository.findByNameAndChannelId(
      dto.name,
      dto.channelId,
    );
    if (existingTopic) {
      throw new ConflictException(
        `Topic "${dto.name}" đã tồn tại trong channel này`,
      );
    }

    return this.topicRepository.create({
      name: dto.name,
      color: dto.color || "#3B82F6",
      channelId: dto.channelId,
      createdBy: userId,
    });
  }
}

