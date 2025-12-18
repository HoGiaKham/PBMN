import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PageWelcomeMessage } from "../../domain/entities/page-welcome-message.entity";

@Injectable()
export class FindOnePageWelcomeMessageUseCase {
  private readonly logger = new Logger(FindOnePageWelcomeMessageUseCase.name);

  constructor(
    @InjectRepository(PageWelcomeMessage)
    private readonly repo: Repository<PageWelcomeMessage>,
  ) {}

  /**
   * Find one page welcome message
   *
   * @param id - Message ID
   * @param userId - User ID
   * @returns PageWelcomeMessage
   */
  async execute(id: string, userId: string): Promise<PageWelcomeMessage> {
    const entity = await this.repo.findOne({ where: { id, userId } });
    if (!entity) throw new NotFoundException("PageWelcomeMessage not found");
    return entity;
  }
}

