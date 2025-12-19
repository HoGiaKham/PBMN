import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AdChannelWorkflow } from "../../domain/entities/ad-channel-workflow.entity";
import { AdChannel } from "../../domain/entities/ad-channel.entity";
import { Workflow } from "../../../workflow/domain/entities/workflow.entity";

/**
 * Use case: Gán một workflow vào adChannel cho đúng user
 */
@Injectable()
export class AddWorkflowToAdChannelUseCase {
  constructor(
    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,
    @InjectRepository(Workflow)
    private readonly workflowRepo: Repository<Workflow>,
    @InjectRepository(AdChannelWorkflow)
    private readonly acwRepo: Repository<AdChannelWorkflow>,
  ) {}

  async execute(
    userId: string,
    channelId: string,
    workflowId: string,
  ): Promise<AdChannelWorkflow> {
    const channel = await this.adChannelRepo.findOneBy({ id: channelId });
    if (!channel) throw new NotFoundException("AdChannel không tồn tại");

    const normalizedWorkflowId = workflowId.trim();

    const workflow = await this.workflowRepo.findOneBy({
      id: normalizedWorkflowId,
    });
    if (!workflow) throw new NotFoundException("Workflow không tồn tại");

    // kiểm tra tồn tại theo (userId, channelId, workflowId)
    const existing = await this.acwRepo.findOne({
      where: {
        userId,
        adChannel: { id: channelId },
        workflow: { id: normalizedWorkflowId },
      },
    });
    if (existing) return existing;

    const relation = this.acwRepo.create({
      userId,
      adChannel: channel,
      workflow,
    });

    return this.acwRepo.save(relation);
  }
}
