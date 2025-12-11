import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TelesalesFlowAssignmentChannelEntity } from "../../entities/telesales-flow-assignment-channel.entity";

@Injectable()
export class GetChannelsByFlowIdUseCase {
  constructor(
    @InjectRepository(TelesalesFlowAssignmentChannelEntity)
    private readonly flowChannelRepository: Repository<TelesalesFlowAssignmentChannelEntity>,
  ) {}

  async execute(flowId: string): Promise<Array<{ channelId: string; providerId: string; providerName: string }>> {
    const flowChannels = await this.flowChannelRepository
      .createQueryBuilder("fc")
      .innerJoin("fc.channel", "channel")
      .addSelect([
        "channel.id",
        "channel.providerId",
        "channel.providerName",
      ])
      .where("fc.flowId = :flowId", { flowId })
      .getMany();

    return flowChannels
      .filter((fc) => fc.channel !== null && fc.channel !== undefined)
      .map((fc) => ({
        channelId: fc.channel.id,
        providerId: fc.channel.providerId,
        providerName: fc.channel.providerName,
      }));
  }
}

