import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { QuickReplyTemplateTopicRepositoryToken } from "src/shared/tokens/di.tokens";
import { IQuickReplyTemplateTopicRepository } from "../../../domain/repositories/quick-reply-template-topic.repository.interface";
import { QuickReplyTemplateTopicEntity } from "../../../domain/entities/quick-reply-template-topic.entity";
import { UpdateTopicDto } from "../../dto/update-topic.dto";
import { ResourceNotFoundException } from "src/common/exceptions";

/**
 * Use case: Cập nhật topic
 */
@Injectable()
export class UpdateTopicUseCase {
  constructor(
    @Inject(QuickReplyTemplateTopicRepositoryToken)
    private readonly topicRepository: IQuickReplyTemplateTopicRepository,
  ) {}

  async execute(
    _userId: string,
    id: string,
    dto: UpdateTopicDto,
  ): Promise<QuickReplyTemplateTopicEntity> {
    const topic = await this.topicRepository.findById(id);
    if (!topic) {
      throw new ResourceNotFoundException("Topic", id);
    }

    if (dto.name && dto.name !== topic.name) {
      const existingTopic = await this.topicRepository.findByNameAndChannelId(
        dto.name,
        topic.channelId,
      );
      if (existingTopic) {
        throw new ConflictException(
          `Topic "${dto.name}" đã tồn tại trong channel này`,
        );
      }
    }

    // @ts-ignore - Interface đã được override để sử dụng string ID
    await this.topicRepository.update(id, dto);
    const updated = await this.topicRepository.findById(id);
    if (!updated) {
      throw new ResourceNotFoundException("Topic", id);
    }

    return updated;
  }
}

