import { Inject, Injectable } from "@nestjs/common";
import { QuickReplyTemplateRepositoryToken } from "src/shared/tokens/di.tokens";
import { IQuickReplyTemplateRepository } from "../../../domain/repositories/quick-reply-template.repository.interface";
import { QuickReplyTemplateEntity } from "../../../domain/entities/quick-reply-template.entity";

/**
 * Use case: Lấy tất cả template của nhiều channels (cho group chat)
 */
@Injectable()
export class FindTemplatesByChannelIdsUseCase {
  constructor(
    @Inject(QuickReplyTemplateRepositoryToken)
    private readonly templateRepository: IQuickReplyTemplateRepository,
  ) {}

  async execute(channelIds: string[]): Promise<QuickReplyTemplateEntity[]> {
    return this.templateRepository.findByChannelIds(channelIds);
  }
}

