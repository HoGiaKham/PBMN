import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, In } from "typeorm";
import { Channel } from "../../../channels/domain/entities/channel.entity";
import { AccountChannel } from "../../../channels/domain/entities/account-channel.entity";
import { TelesalesFlowAssignmentChannelEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment-channel.entity";
import { TelesalesFlowDataEntity } from "../../../telesales-flow-data/domain/entities/telesales-flow-data.entity";
import { TelesalesFlowAssignmentEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment.entity";
import { ApproveStatus } from "src/shared/enums/telesales.enums";
import { AccountChannelRole } from "../../../channels/types/enums/account-channel-role.enum";

export interface UserChannelDto {
  channelId: string;
  providerId: string;
  providerName: string;
  flowId?: string;
  flowName?: string;
}

export interface UserFlowDataDto {
  id: string;
  name?: string | null;
  type: string;
  flowId?: string;
  flowName?: string;
  isActive: boolean;
  approveStatus: string;
  metadata?: Record<string, any> | null;
}

export interface UserChannelsAndFlowDataResponseDto {
  channels: UserChannelDto[];
  flowData: UserFlowDataDto[];
}

@Injectable()
export class GetUserChannelsAndFlowDataUseCase {
  constructor(
    @InjectRepository(Channel)
    private readonly channelRepository: Repository<Channel>,
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepository: Repository<AccountChannel>,
    @InjectRepository(TelesalesFlowAssignmentChannelEntity)
    private readonly flowChannelRepository: Repository<TelesalesFlowAssignmentChannelEntity>,
    @InjectRepository(TelesalesFlowDataEntity)
    private readonly flowDataRepository: Repository<TelesalesFlowDataEntity>,
    @InjectRepository(TelesalesFlowAssignmentEntity)
    private readonly flowRepository: Repository<TelesalesFlowAssignmentEntity>,
  ) {}

  /**
   * Execute use case: Lấy channels và flow_data của user hiện tại
   */
  async execute(userId: string): Promise<UserChannelsAndFlowDataResponseDto> {
    // 1. Lấy tất cả channels mà user sở hữu (qua AccountChannel với role AD_OWNER hoặc là owner)
    const accountChannels = await this.accountChannelRepository.find({
      where: { userId },
      relations: ["channel"],
      select: {
        id: true,
        channelId: true,
        userId: true,
        roles: true,
        channel: {
          id: true,
          providerId: true,
          providerName: true,
        },
      },
    });

    // Filter channels mà user sở hữu (có role AD_OWNER)
    const userChannelIds = accountChannels
      .filter((ac) => {
        if (!ac.channel) return false;
        // Check nếu user có role AD_OWNER
        const roles = ac.roles || [];
        return roles.includes(AccountChannelRole.AD_OWNER);
      })
      .map((ac) => ac.channelId);

    // 2. Lấy flow info cho các channels này
    const flowChannels = await this.flowChannelRepository.find({
      where: { channelId: In(userChannelIds) },
      relations: ["flow"],
      select: {
        channelId: true,
        flowId: true,
        flow: {
          id: true,
          name: true,
          isActive: true,
        },
      },
    });

    // Tạo map channelId -> flow
    const flowMap = new Map<
      string,
      { id: string; name: string }
    >();
    flowChannels.forEach((fc) => {
      if (fc.flow && fc.flow.isActive) {
        flowMap.set(fc.channelId, {
          id: fc.flow.id,
          name: fc.flow.name,
        });
      }
    });

    // 3. Build channels DTO
    const channels: UserChannelDto[] = accountChannels
      .filter((ac): ac is typeof ac & { channel: NonNullable<typeof ac.channel> } => {
        if (!ac.channel) return false;
        const roles = ac.roles || [];
        return roles.includes(AccountChannelRole.AD_OWNER);
      })
      .map((ac) => {
        const flow = flowMap.get(ac.channelId);
        return {
          channelId: ac.channel.id,
          providerId: ac.channel.providerId,
          providerName: ac.channel.providerName,
          flowId: flow?.id,
          flowName: flow?.name,
        };
      });

    // 4. Lấy flow_data của user (active và approved)
    const flowDataList = await this.flowDataRepository.find({
      where: {
        userId,
        isActive: true,
        approveStatus: ApproveStatus.APPROVED,
      },
      relations: ["user"],
      select: {
        id: true,
        name: true,
        type: true,
        flowId: true,
        isActive: true,
        approveStatus: true,
        metadata: true,
      },
    });

    // 5. Lấy flow info cho flow_data
    const flowIds = Array.from(
      new Set(flowDataList.map((fd) => fd.flowId).filter((id): id is string => !!id)),
    );
    const flows =
      flowIds.length > 0
        ? await this.flowRepository.find({
            where: { id: In(flowIds), isActive: true },
            select: {
              id: true,
              name: true,
            },
          })
        : [];

    const flowNameMap = new Map<string, string>();
    flows.forEach((flow) => {
      flowNameMap.set(flow.id, flow.name);
    });

    // 6. Build flow_data DTO
    const flowData: UserFlowDataDto[] = flowDataList.map((fd) => ({
      id: fd.id,
      name: fd.name || null,
      type: fd.type,
      flowId: fd.flowId || undefined,
      flowName: fd.flowId ? flowNameMap.get(fd.flowId) : undefined,
      isActive: fd.isActive,
      approveStatus: fd.approveStatus,
      metadata: fd.metadata || null,
    }));

    return {
      channels,
      flowData,
    };
  }
}

