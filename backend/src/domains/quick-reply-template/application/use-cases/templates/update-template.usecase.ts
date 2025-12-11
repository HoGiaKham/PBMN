import { Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { QuickReplyTemplateRepositoryToken } from "src/shared/tokens/di.tokens";
import { IQuickReplyTemplateRepository } from "../../../domain/repositories/quick-reply-template.repository.interface";
import { QuickReplyTemplateEntity } from "../../../domain/entities/quick-reply-template.entity";
import { QuickReplyTemplateMessageEntity } from "../../../domain/entities/quick-reply-template-message.entity";
import { UpdateQuickReplyTemplateDto } from "../../dto/update-quick-reply-template.dto";
import { ResourceNotFoundException } from "src/common/exceptions";

/**
 * Use case: Cập nhật template
 */
@Injectable()
export class UpdateTemplateUseCase {
  constructor(
    @Inject(QuickReplyTemplateRepositoryToken)
    private readonly templateRepository: IQuickReplyTemplateRepository,
    @InjectRepository(QuickReplyTemplateMessageEntity)
    private readonly messageRepository: Repository<QuickReplyTemplateMessageEntity>,
  ) {}

  async execute(
    userId: string,
    id: string,
    dto: UpdateQuickReplyTemplateDto,
  ): Promise<QuickReplyTemplateEntity> {
    const template = await this.templateRepository.findByIdWithMessages(id);
    if (!template) {
      throw new ResourceNotFoundException("Template", id);
    }

    const { messages, ...templateData } = dto;
    const updateData: Partial<QuickReplyTemplateEntity> = {
      ...templateData,
      updatedBy: userId,
    };

    // @ts-ignore - Interface đã được override để sử dụng string ID
    await this.templateRepository.update(id, updateData);

    // Cập nhật messages nếu có
    if (messages) {
      // Xóa messages cũ
      await this.messageRepository.delete({ templateId: id });

      // Tạo messages mới
      if (messages.length > 0) {
        const messageEntities = messages.map((msg) => {
          const messageEntity = new QuickReplyTemplateMessageEntity();
          Object.assign(messageEntity, msg);
          messageEntity.templateId = id;
          return messageEntity;
        });

        await this.messageRepository.save(messageEntities);
      }
    }

    const updated = await this.templateRepository.findByIdWithMessages(id);
    if (!updated) {
      throw new ResourceNotFoundException("Template", id);
    }

    return updated;
  }
}

