import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AdChannelWorkflow } from "../../domain/entities/ad-channel-workflow.entity";
import { AdChannel } from "../../domain/entities/ad-channel.entity";
import { Workflow } from "../../../workflow/domain/entities/workflow.entity";

/**
 * Use case: Lấy danh sách workflows được gán vào một adChannel cho đúng user
 */
@Injectable()
export class GetWorkflowsForAdChannelUseCase {
  constructor(
    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,
    @InjectRepository(AdChannelWorkflow)
    private readonly acwRepo: Repository<AdChannelWorkflow>,
  ) {}

  async execute(userId: string, channelId: string): Promise<Workflow[]> {
    const channel = await this.adChannelRepo.findOne({
      where: { id: channelId },
      relations: ["accountAdChannels"],
    });

    if (!channel) return [];

    const relations = await this.acwRepo.find({
      where: {
        userId,
        adChannel: { id: channelId },
      },
      relations: ["workflow"],
    });

    return relations.map((r) => r.workflow);
  }
}
