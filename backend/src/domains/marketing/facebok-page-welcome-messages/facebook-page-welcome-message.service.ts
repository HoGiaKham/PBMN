import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PageWelcomeMessage } from "./entities/facebook-page-welcome-message.entity";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

@Injectable()
export class PageWelcomeMessageService {
  constructor(
    @InjectRepository(PageWelcomeMessage)
    private readonly repo: Repository<PageWelcomeMessage>,
  ) {}

  async createOrUpdate(
    userId: number,
    name: string,
    config: Record<string, any>,
    id?: number,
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

  async findAll(
    userId: number,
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

  async findOne(id: number, userId: number): Promise<PageWelcomeMessage> {
    const entity = await this.repo.findOne({ where: { id, userId } });
    if (!entity) throw new NotFoundException("PageWelcomeMessage not found");
    return entity;
  }

  async remove(id: number, userId: number): Promise<void> {
    const entity = await this.findOne(id, userId);
    await this.repo.remove(entity);
  }
}
