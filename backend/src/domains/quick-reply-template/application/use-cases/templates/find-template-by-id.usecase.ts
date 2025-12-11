import { Inject, Injectable } from "@nestjs/common";
import { QuickReplyTemplateRepositoryToken } from "src/shared/tokens/di.tokens";
import { IQuickReplyTemplateRepository } from "../../../domain/repositories/quick-reply-template.repository.interface";
import { QuickReplyTemplateEntity } from "../../../domain/entities/quick-reply-template.entity";
import { ResourceNotFoundException } from "src/common/exceptions";

/**
 * Use case: Lấy template theo ID
 */
@Injectable()
export class FindTemplateByIdUseCase {
  constructor(
    @Inject(QuickReplyTemplateRepositoryToken)
    private readonly templateRepository: IQuickReplyTemplateRepository,
  ) {}

  async execute(id: string): Promise<QuickReplyTemplateEntity> {
    const template = await this.templateRepository.findByIdWithMessages(id);
    if (!template) {
      throw new ResourceNotFoundException("Template", id);
    }
    return template;
  }
}

