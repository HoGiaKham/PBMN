import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { Repository } from "typeorm";
import { TemplateCampaign } from "../../domain/entities/template-campaign.entity";
import FilterTemplateCampaignDto from "../dto/filter-template-campaign.dto";

@Injectable()
export class FindAllTemplateCampaignsUseCase {
  private readonly logger = new Logger(FindAllTemplateCampaignsUseCase.name);

  constructor(
    @InjectRepository(TemplateCampaign)
    private readonly repo: Repository<TemplateCampaign>,
  ) {}

  /**
   * Find all template campaigns
   *
   * @param userId - User ID
   * @param query - FilterTemplateCampaignDto
   * @returns PaginatedResult<TemplateCampaign>
   */
  async execute(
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
}
