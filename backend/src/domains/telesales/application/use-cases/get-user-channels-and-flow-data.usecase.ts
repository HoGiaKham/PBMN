import { Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { ApproveStatus } from "src/shared/enums/telesales.enums";
import { UserRepositoryToken } from "src/shared/tokens/di.tokens";
import { PERMISSIONS } from "src/shared/value-objects/permission.contants";
import { In, Repository } from "typeorm";
import { AccountChannel } from "../../../channels/domain/entities/account-channel.entity";
import { AccountChannelRole } from "../../../channels/types/enums/account-channel-role.enum";
import { TelesalesFlowAssignmentChannelEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment-channel.entity";
import { TelesalesFlowAssignmentEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment.entity";
import { TelesalesFlowDataEntity } from "../../../telesales-flow-data/domain/entities/telesales-flow-data.entity";
import { IUserRepository } from "../../../users/domain/repositories/user.repository.interface";
import {
  UserChannelDto,
  UserChannelsAndFlowDataResponseDto,
  UserFlowDataDto,
} from "../dto/user-channels-and-flow-data.dto";

@Injectable()
export class GetUserChannelsAndFlowDataUseCase {
  constructor( 
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepository: Repository<AccountChannel>,
    @InjectRepository(TelesalesFlowAssignmentChannelEntity)
    private readonly flowChannelRepository: Repository<TelesalesFlowAssignmentChannelEntity>,
    @InjectRepository(TelesalesFlowDataEntity)
    private readonly flowDataRepository: Repository<TelesalesFlowDataEntity>,
    @InjectRepository(TelesalesFlowAssignmentEntity)
    private readonly flowRepository: Repository<TelesalesFlowAssignmentEntity>,
    @Inject(UserRepositoryToken)
    private readonly userRepository: IUserRepository,
  ) {}

  /**
   * Execute use case: Lấy channels và flow_data của user hiện tại
   */
  async execute(userId: string): Promise<UserChannelsAndFlowDataResponseDto> {
    // 0. Kiểm tra user có permission MAIN_TELESALE_TASK_MARKETING_UPDATE_FLOW không
    const hasUpdateFlowPermission = await this.userRepository.hasPermission(
      userId,
      PERMISSIONS.MAIN_TELESALE_TASK_MARKETING_UPDATE_FLOW,
    );

    let channels: UserChannelDto[] = [];

    if (hasUpdateFlowPermission) {
      // Nếu có quyền: Lấy tất cả channels từ flowChannels (chỉ cần flow active)
      const allFlowChannels = await this.flowChannelRepository.find({
        relations: ["flow", "channel"],
        select: {
          channelId: true,
          flowId: true,
          flow: {
            id: true,
            name: true,
            isActive: true,
          },
          channel: {
            id: true,
            providerId: true,
            providerName: true,
          },
        },
      });

      // Filter chỉ lấy flowChannels có flow active và channel
      const activeFlowChannels = allFlowChannels.filter(
        (fc): fc is typeof fc & { flow: NonNullable<typeof fc.flow>; channel: NonNullable<typeof fc.channel> } =>
          !!fc.flow && fc.flow.isActive && !!fc.channel,
      );

      // Build channels DTO từ flowChannels
      channels = activeFlowChannels.map((fc) => ({
        channelId: fc.channel.id,
        providerId: fc.channel.providerId,
        providerName: fc.channel.providerName,
        flowId: fc.flow.id,
        flowName: fc.flow.name,
      }));
    } else {
      // Logic cũ: Lấy channels từ AccountChannel với role AD_OWNER
      // 1. Lấy tất cả channels mà user sở hữu (qua AccountChannel với role AD_OWNER)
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
      channels = accountChannels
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
    }

    // 4. Lấy flow_data (active và approved)
    // Nếu có quyền: lấy tất cả flowData (không filter theo userId)
    // Nếu không có quyền: chỉ lấy flowData của user hiện tại
    const flowDataWhere: any = {
      isActive: true,
      approveStatus: ApproveStatus.APPROVED,
    };
    if (!hasUpdateFlowPermission) {
      flowDataWhere.userId = userId;
    }

    const flowDataList = await this.flowDataRepository.find({
      where: flowDataWhere,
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

