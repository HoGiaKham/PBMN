import { Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { QuickReplyTemplateRepositoryToken } from "src/shared/tokens/di.tokens";
import { IQuickReplyTemplateRepository } from "../../../domain/repositories/quick-reply-template.repository.interface";
import { QuickReplyTemplateEntity } from "../../../domain/entities/quick-reply-template.entity";
import { QuickReplyTemplateMessageEntity } from "../../../domain/entities/quick-reply-template-message.entity";
import { CreateQuickReplyTemplateDto } from "../../dto/create-quick-reply-template.dto";

/**
 * Use case: Tạo template mới cho một channel
 */
@Injectable()
export class CreateTemplateUseCase {
  constructor(
    @Inject(QuickReplyTemplateRepositoryToken)
    private readonly templateRepository: IQuickReplyTemplateRepository,
    @InjectRepository(QuickReplyTemplateMessageEntity)
    private readonly messageRepository: Repository<QuickReplyTemplateMessageEntity>,
  ) {}

  async execute(
    userId: string,
    dto: CreateQuickReplyTemplateDto,
  ): Promise<QuickReplyTemplateEntity> {
    const { messages, ...templateData } = dto;

    // Nếu không có order được chỉ định, tự động set order = max(order) + 1
    let order = dto.order;
    if (order === undefined || order === null) {
      const maxOrder = await this.templateRepository.getMaxOrderByChannelId(
        dto.channelId,
      );
      order = maxOrder + 1;
    }

    const template = await this.templateRepository.create({
      ...templateData,
      isActive: dto.isActive ?? true,
      order,
      createdBy: userId,
    });

    // Tạo messages
    if (messages && messages.length > 0) {
      const messageEntities = messages.map((msg) => {
        const messageEntity = new QuickReplyTemplateMessageEntity();
        Object.assign(messageEntity, msg);
        messageEntity.templateId = template.id;
        return messageEntity;
      });

      await this.messageRepository.save(messageEntities);
    }

    const result = await this.templateRepository.findByIdWithMessages(
      template.id,
    );
    return result || template;
  }
}

