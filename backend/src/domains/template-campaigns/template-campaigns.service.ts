import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { Repository } from "typeorm";
import FilterTemplateCampaignDto from "./dtos/filter-template-campaign.dto";
import { TemplateCampaign } from "./entities/template-campaign.entity";

@Injectable()
export class TemplateCampaignService {
  constructor(
    @InjectRepository(TemplateCampaign)
    private readonly repo: Repository<TemplateCampaign>,
  ) {}

  async createOrUpdate(
    userId: string,
    name: string,
    config: {
      campaign: Record<string, any>;
      adset: Record<string, any>;
      ad: Record<string, any>;
    },
    id?: string,
  ): Promise<TemplateCampaign> {
    let entity: TemplateCampaign | null;

    if (id) {
      entity = await this.repo.findOne({ where: { id, userId } });
      if (!entity) throw new NotFoundException("TemplateCampaign not found");
      entity.name = name;
      entity.config = config;
    } else {
      entity = this.repo.create({ userId, name, config });
    }

    return this.repo.save(entity);
  }

  async findAll(
    userId: string,
    query: FilterTemplateCampaignDto,
  ): Promise<PaginatedResult<TemplateCampaign>> {
    const { page = 1, limit = 20, name } = query;

    const qb = this.repo
      .createQueryBuilder("template")
      .where("template.userId = :userId", { userId })
      .orderBy("template.createdAt", "DESC")
      .skip((page - 1) * limit)
      .take(limit);

    if (name) {
      qb.andWhere("template.name LIKE :name", { name: `%${name}%` });
    }

    const [data, total] = await qb.getManyAndCount();

    return { data, total, page, limit };
  }

  async findOne(id: string, userId: string): Promise<TemplateCampaign> {
    const entity = await this.repo.findOne({ where: { id, userId } });
    if (!entity) throw new NotFoundException("TemplateCampaign not found");
    return entity;
  }

  async remove(id: string, userId: string): Promise<void> {
    const entity = await this.findOne(id, userId);
    await this.repo.remove(entity);
  }
}
