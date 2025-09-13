import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PageWelcomeMessage } from "./entities/facebook-page-welcome-message.entity";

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

  async findAll(userId: number): Promise<PageWelcomeMessage[]> {
    return this.repo.find({ where: { userId } });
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
