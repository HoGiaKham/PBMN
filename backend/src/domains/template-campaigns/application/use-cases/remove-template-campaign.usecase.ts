import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TemplateCampaign } from "../../domain/entities/template-campaign.entity";
import { FindOneTemplateCampaignUseCase } from "./find-one-template-campaign.usecase";

@Injectable()
export class RemoveTemplateCampaignUseCase {
  private readonly logger = new Logger(RemoveTemplateCampaignUseCase.name);

  constructor(
    @InjectRepository(TemplateCampaign)
    private readonly repo: Repository<TemplateCampaign>,
    private readonly findOneTemplateCampaignUseCase: FindOneTemplateCampaignUseCase,
  ) {}

  /**
   * Remove template campaign
   *
   * @param id - Template ID
   * @param userId - User ID
   * @returns void
   */
  async execute(id: string, userId: string): Promise<void> {
    const entity = await this.findOneTemplateCampaignUseCase.execute(
      id,
      userId,
    );
    await this.repo.remove(entity);
  }
}
