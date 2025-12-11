import { Inject, Injectable } from "@nestjs/common";
import { QuickReplyTemplateRepositoryToken } from "src/shared/tokens/di.tokens";
import { IQuickReplyTemplateRepository } from "../../../domain/repositories/quick-reply-template.repository.interface";
import { ResourceNotFoundException } from "src/common/exceptions";

/**
 * Use case: Xóa template
 */
@Injectable()
export class DeleteTemplateUseCase {
  constructor(
    @Inject(QuickReplyTemplateRepositoryToken)
    private readonly templateRepository: IQuickReplyTemplateRepository,
  ) {}

  async execute(id: string): Promise<void> {
    const template = await this.templateRepository.findByIdWithMessages(id);
    if (!template) {
      throw new ResourceNotFoundException("Template", id);
    }

    // @ts-ignore - Interface đã được override để sử dụng string ID
    await this.templateRepository.delete(id);
  }
}

