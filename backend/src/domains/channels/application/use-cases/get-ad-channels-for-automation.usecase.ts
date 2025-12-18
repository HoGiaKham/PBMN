import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AdChannel } from "../../domain/entities/ad-channel.entity";

/**
 * Use case: Lấy ad channels cho automation workflow
 */
@Injectable()
export class GetAdChannelsForAutomationUseCase {
  constructor(
    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,
  ) {}

  async execute({
    workflowId,
    isActive,
  }: {
    workflowId: string;
    isActive?: boolean;
  }): Promise<AdChannel[]> {
    const normalizedWorkflowId = workflowId.trim();

    const qb = this.adChannelRepo
      .createQueryBuilder("adChannel")
      .innerJoinAndSelect("adChannel.accountAdChannels", "acc")
      .innerJoin(
        "ad_channel_workflows",
        "acw",
        "acw.ad_channel_id = adChannel.id",
      )
      .andWhere("acw.workflow_id = :workflowId", {
        workflowId: normalizedWorkflowId,
      });

    if (isActive !== undefined) {
      qb.andWhere("acc.isActive = :isActive", { isActive });
    }

    return qb.getMany();
  }
}

