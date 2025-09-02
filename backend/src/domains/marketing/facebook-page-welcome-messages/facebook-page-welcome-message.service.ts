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

  async create(
    userId: number,
    name: string,
    config: Record<string, any>,
  ): Promise<PageWelcomeMessage> {
    const entity = this.repo.create({ userId, name, config });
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

  async update(
    id: number,
    userId: number,
    name: string,
    config: Record<string, any>,
  ): Promise<PageWelcomeMessage> {
    const entity = await this.findOne(id, userId);
    entity.config = config;
    entity.name = name;
    return this.repo.save(entity);
  }

  async remove(id: number, userId: number): Promise<void> {
    const entity = await this.findOne(id, userId);
    await this.repo.remove(entity);
  }
}
