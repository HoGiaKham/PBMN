import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PageWelcomeMessage } from "../../domain/entities/page-welcome-message.entity";
import { FindOnePageWelcomeMessageUseCase } from "./find-one-page-welcome-message.usecase";

@Injectable()
export class RemovePageWelcomeMessageUseCase {
  private readonly logger = new Logger(RemovePageWelcomeMessageUseCase.name);

  constructor(
    @InjectRepository(PageWelcomeMessage)
    private readonly repo: Repository<PageWelcomeMessage>,
    private readonly findOnePageWelcomeMessageUseCase: FindOnePageWelcomeMessageUseCase,
  ) {}

  /**
   * Remove page welcome message
   *
   * @param id - Message ID
   * @param userId - User ID
   * @returns void
   */
  async execute(id: string, userId: string): Promise<void> {
    const entity = await this.findOnePageWelcomeMessageUseCase.execute(
      id,
      userId,
    );
    await this.repo.remove(entity);
  }
}
