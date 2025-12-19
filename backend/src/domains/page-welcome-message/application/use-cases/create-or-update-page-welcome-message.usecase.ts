import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PageWelcomeMessage } from "../../domain/entities/page-welcome-message.entity";

@Injectable()
export class CreateOrUpdatePageWelcomeMessageUseCase {
  private readonly logger = new Logger(
    CreateOrUpdatePageWelcomeMessageUseCase.name,
  );

  constructor(
    @InjectRepository(PageWelcomeMessage)
    private readonly repo: Repository<PageWelcomeMessage>,
  ) {}

  /**
   * Create or update page welcome message
   *
   * @param userId - User ID
   * @param name - Message name
   * @param config - Message config
   * @param id - Optional ID for update
   * @returns PageWelcomeMessage
   */
  async execute(
    userId: string,
    name: string,
    config: Record<string, any>,
    id?: string,
  ): Promise<PageWelcomeMessage> {
    let entity: PageWelcomeMessage | null;

    if (id) {
      // update
      entity = await this.repo.findOne({ where: { id, userId } });
      if (!entity) throw new NotFoundException("PageWelcomeMessage not found");
      entity.name = name;
      entity.config = config;
    } else {
      // create
      entity = this.repo.create({ userId, name, config });
    }

    return this.repo.save(entity);
  }
}
