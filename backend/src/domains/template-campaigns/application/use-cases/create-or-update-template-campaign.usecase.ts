import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TemplateCampaign } from "../../domain/entities/template-campaign.entity";

@Injectable()
export class CreateOrUpdateTemplateCampaignUseCase {
  private readonly logger = new Logger(
    CreateOrUpdateTemplateCampaignUseCase.name,
  );

  constructor(
    @InjectRepository(TemplateCampaign)
    private readonly repo: Repository<TemplateCampaign>,
  ) {}

  /**
   * Create or update template campaign
   *
   * @param userId - User ID
   * @param name - Template name
   * @param config - Template config
   * @param id - Optional ID for update
   * @returns TemplateCampaign
   */
  async execute(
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
}
