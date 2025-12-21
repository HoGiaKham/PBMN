import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TelesalesFlowAssignmentChannelEntity } from "../../domain/entities/telesales-flow-assignment-channel.entity";
import { TelesalesFlowDataRepository } from "../../../telesales-flow-data/domain/repositories/telesales-flow-data.repository";
import { ApproveStatus } from "src/shared/enums/telesales.enums";
import { FlowDataSourceResponseDto } from "../dto/flow-data-source-response.dto";

@Injectable()
export class GetFlowDataSourceUseCase {
  constructor(
    @InjectRepository(TelesalesFlowAssignmentChannelEntity)
    private readonly flowChannelRepository: Repository<TelesalesFlowAssignmentChannelEntity>,
    private readonly telesalesFlowDataRepository: TelesalesFlowDataRepository,
  ) {}

  async execute(flowId: string): Promise<FlowDataSourceResponseDto> {
    // 1. Lấy channels từ flowChannels
    const flowChannels = await this.flowChannelRepository
      .createQueryBuilder("fc")
      .innerJoin("fc.channel", "channel")
      .addSelect(["channel.id", "channel.providerId", "channel.providerName"])
      .where("fc.flowId = :flowId", { flowId })
      .getMany();

    const channels = flowChannels
      .filter((fc) => fc.channel !== null && fc.channel !== undefined)
      .map((fc) => ({
        channelId: fc.channel.id,
        providerId: fc.channel.providerId,
        providerName: fc.channel.providerName,
      }));

    // 2. Lấy flow-data sources từ TelesalesFlowDataRepository
    const flowDataList = await this.telesalesFlowDataRepository.findAll({
      flowId,
      isActive: true,
      approveStatus: ApproveStatus.APPROVED,
      page: 1,
      limit: 1000,
    });

    const sources = flowDataList.data.map((fd) => ({
      id: fd.id,
      name: fd.name || null,
      userId: fd.userId,
      type: fd.type,
      isActive: fd.isActive,
      approveStatus: fd.approveStatus,
      metadata: fd.metadata || null,
    }));

    return {
      channels,
      sources,
    };
  }
}

