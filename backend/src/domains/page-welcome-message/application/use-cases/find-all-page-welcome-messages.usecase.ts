import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { Repository } from "typeorm";
import { PageWelcomeMessage } from "../../domain/entities/page-welcome-message.entity";

@Injectable()
export class FindAllPageWelcomeMessagesUseCase {
  private readonly logger = new Logger(FindAllPageWelcomeMessagesUseCase.name);

  constructor(
    @InjectRepository(PageWelcomeMessage)
    private readonly repo: Repository<PageWelcomeMessage>,
  ) {}

  /**
   * Find all page welcome messages
   *
   * @param userId - User ID
   * @param page - Page number
   * @param limit - Limit per page
   * @returns PaginatedResult<PageWelcomeMessage>
   */
  async execute(
    userId: string,
    page = 1,
    limit = 20,
  ): Promise<PaginatedResult<PageWelcomeMessage>> {
    const [data, total] = await this.repo.findAndCount({
      where: { userId },
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: "DESC" },
    });

    return { data, total, page, limit };
  }
}

