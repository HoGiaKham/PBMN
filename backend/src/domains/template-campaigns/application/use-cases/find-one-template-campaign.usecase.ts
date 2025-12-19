import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TemplateCampaign } from "../../domain/entities/template-campaign.entity";

@Injectable()
export class FindOneTemplateCampaignUseCase {
  private readonly logger = new Logger(FindOneTemplateCampaignUseCase.name);

  constructor(
    @InjectRepository(TemplateCampaign)
    private readonly repo: Repository<TemplateCampaign>,
  ) {}

  /**
   * Find one template campaign
   *
   * @param id - Template ID
   * @param userId - User ID
   * @returns TemplateCampaign
   */
  async execute(id: string, userId: string): Promise<TemplateCampaign> {
    const entity = await this.repo.findOne({ where: { id, userId } });
    if (!entity) throw new NotFoundException("TemplateCampaign not found");
    return entity;
  }
}
