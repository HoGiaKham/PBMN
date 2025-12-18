import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AdChannelWorkflow } from "../../domain/entities/ad-channel-workflow.entity";

/**
 * Use case: Gỡ workflow khỏi adChannel cho đúng user
 */
@Injectable()
export class RemoveWorkflowFromAdChannelUseCase {
  constructor(
    @InjectRepository(AdChannelWorkflow)
    private readonly acwRepo: Repository<AdChannelWorkflow>,
  ) {}

  async execute(
    userId: string,
    channelId: string,
    workflowId: string,
  ): Promise<{ success: boolean }> {
    const normalizedWorkflowId = workflowId.trim();

    const relation = await this.acwRepo.findOne({
      where: {
        userId,
        adChannel: { id: channelId },
        workflow: { id: normalizedWorkflowId },
      },
    });

    if (!relation) {
      throw new NotFoundException(
        "Quan hệ AdChannel-Workflow không tồn tại hoặc đã bị xóa",
      );
    }

    await this.acwRepo.remove(relation);
    return { success: true };
  }
}

