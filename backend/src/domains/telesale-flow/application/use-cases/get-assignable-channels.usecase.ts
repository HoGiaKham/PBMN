import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AssignmentFlowChannelOption } from "../dto/telesales-flow-assignment-response.dto";
import { Channel } from "../../../channels/domain/entities/channel.entity";
import { TelesalesFlowAssignmentChannelEntity } from "../../domain/entities/telesales-flow-assignment-channel.entity";

@Injectable()
export class GetAssignableChannelsUseCase {
  constructor(
    @InjectRepository(Channel)
    private readonly channelRepository: Repository<Channel>,
    @InjectRepository(TelesalesFlowAssignmentChannelEntity)
    private readonly flowChannelRepository: Repository<TelesalesFlowAssignmentChannelEntity>,
  ) { }

  async execute(): Promise<AssignmentFlowChannelOption[]> {
    // Load tất cả channels
    const channels = await this.channelRepository.find({
      // where: { accountChannels: { isActive: true } },
      order: { providerName: "ASC" },
    });

    // Load tất cả flowChannel mappings với flow relations
    const flowChannels = await this.flowChannelRepository.find({
      relations: ["flow"],
      select: {
        channelId: true,
        flowId: true,
        flow: {
          id: true,
          name: true,
        },
      },
    });

    // Tạo map từ channelId -> flow
    const flowMap = new Map<string, { id: string; name: string }>();
    flowChannels.forEach((fc) => {
      if (fc.flow) {
        flowMap.set(fc.channelId, {
          id: fc.flow.id,
          name: fc.flow.name,
        });
      }
    });

    return channels.map((channel) => {
      const flow = flowMap.get(channel.id);

      return {
        channelId: channel.id,
        providerName: channel.providerName,
        providerId: channel.providerId,
        assignedFlowId: flow?.id,
        assignedFlowName: flow?.name,
      };
    });
  }
}
