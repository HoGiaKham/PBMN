import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import {
  PhoneNumberVariants,
  buildPhoneVariantsFromList
} from "src/common/helper/handle-phone-number.helper";
import { FindUserOwnerChannelUseCase } from "src/domains/channels/application/use-cases/find-user-owner-channel.usecase";
import { FindFlowByChannelIdUseCase } from "src/domains/telesale-flow/application/use-cases/find-flow-by-channel-id.usecase";
import { TelesalesFlowDataEntity } from "src/domains/telesales-flow-data/domain/entities/telesales-flow-data.entity";
import { ApproveStatus, TelesalesActivityType, TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";
import { DataSource } from "typeorm";
import { TelesalesFlowAssignmentEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment.entity";
import { User } from "../../../users/domain/entities/user.entity";
import { TelesalesTaskLogEntity } from "../../domain/entities/telesales-task-log.entity";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { CreateTelesalesTaskDto } from "../dto/create-telesales-task.dto";
import { TelesalesTaskLogMessage } from "../shared/constants/telesales-task-log-messages.constants";
import { DetermineCustomerUseCase } from "./determine-customer.usecase";
import { DetermineGroupUseCase } from "./determine-group.usecase";
import { DetermineTaskUseCase } from "./determine-task.usecase";
import { FindNextUserForRoundRobinUseCase } from "./find-next-user-for-round-robin.usecase";
import { ResolveUserPoolUseCase } from "./resolve-user-pool.usecase";

@Injectable()
export class CreateTelesalesTaskUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly resolveUserPool: ResolveUserPoolUseCase, 
    private readonly findNextUserForRoundRobin: FindNextUserForRoundRobinUseCase,
    private readonly findUserOwnerChannel: FindUserOwnerChannelUseCase,
    private readonly findFlowByChannelId: FindFlowByChannelIdUseCase,
    private readonly determineCustomerUseCase: DetermineCustomerUseCase,
    private readonly determineTaskUseCase: DetermineTaskUseCase,
    private readonly determineGroupUseCase: DetermineGroupUseCase,
  ) { }

  /**
   * Execute use case: Tạo task mới với transaction và validation flow/group
   */
  async execute(
    dto: CreateTelesalesTaskDto,
    userId: string | null,
  ): Promise<TelesalesTaskEntity> {
    return this.dataSource.transaction(async (manager) => {
      const taskRepo = manager.getRepository(TelesalesTaskEntity);
      const flowRepo = manager.getRepository(TelesalesFlowAssignmentEntity);
      const userRepo = manager.getRepository(User);
      const logRepo = manager.getRepository(TelesalesTaskLogEntity);
      const flowDataRepo = manager.getRepository(TelesalesFlowDataEntity);

      // Lấy flow từ sourceType và channelId/sourceId
      let flow: TelesalesFlowAssignmentEntity | null = null;
      let finalAssignedUserId: string | null = dto.assignedUserId || null;
      let finalGroupUserId: string | null = dto.groupUserId || null;
      let statusId: string | undefined = dto.statusId;
      let finalAdsUserId: string | undefined = dto.adsUserId;
      let finalFlowId: string | undefined = undefined;

      // Lấy flow từ channelId hoặc sourceId dựa trên sourceType
      if (dto.sourceType === TelesalesTaskSourceType.FACEBOOK_PAGE && dto.channelId) {
        // Facebook Page: lấy flow từ channelId
        flow = await this.findFlowByChannelId.execute(dto.channelId);
        if (!flow) {
          throw new NotFoundException(
            `Không tìm thấy nguồn dữ liệu cho trang ${dto.channelId}`,
          );
        }
        finalFlowId = flow.id;
      } else if (
        (dto.sourceType === TelesalesTaskSourceType.HOTLINE ||
          dto.sourceType === TelesalesTaskSourceType.LADI_PAGE) &&
        dto.sourceId
      ) {
        // Hotline/Ladi Page: lấy flow từ sourceId (TelesalesFlowDataEntity)
        const flowData = await flowDataRepo.findOne({
          where: {
            id: dto.sourceId,
            isActive: true,
            approveStatus: ApproveStatus.APPROVED,
          },
        });

        if (!flowData) {
          throw new NotFoundException(
            `Không tìm thấy nguồn dữ liệu cho nguồn ${dto.sourceId}`,
          );
        }

        if (!flowData.flowId) {
          throw new BadRequestException(
            `Flow data ${dto.sourceId} chưa được gán vào flow nào`,
          );
        }

        // Load flow và validate isActive
        flow = await flowRepo.findOne({
          where: { id: flowData.flowId, isActive: true },
          relations: ["groups", "groups.group"],
        });

        if (!flow) {
          throw new NotFoundException(
            `Không tìm thấy nguồn dữ liệu cho nguồn ${dto.sourceId}`,
          );
        }

        finalFlowId = flow.id;
      }

      // Validate flow tồn tại và active (nếu có sourceType)
      if (dto.sourceType && !flow) {
        throw new BadRequestException(
          `Không thể xác định nguồn của loại ${dto.sourceType}. Vui lòng cung cấp trang hoặc nguồn hợp lệ.`,
        );
      }

      const phonesArray: PhoneNumberVariants = buildPhoneVariantsFromList([dto.phone]);

      // Validate customer có order delivered hay không
      const { customer, hasDeliveredOrder } = await this.determineCustomerUseCase.execute({
        phones: phonesArray,
        flowId: finalFlowId,
      });

      // Sử dụng determineTaskUseCase để tìm existing task và metadata
      const { metadata, preferredAssignedUserId } =
        await this.determineTaskUseCase.execute({
          phone: dto.phone,
          flowId: finalFlowId,
          conversationId: undefined, // Có thể thêm vào DTO sau nếu cần
          channelId: dto.channelId,
        });

      // Resolve user pool
      const userPool = await this.resolveUserPool.execute({
        flowId: finalFlowId,
        isExistingCustomer: hasDeliveredOrder ?? false,
        existingGroupUserId: finalGroupUserId || null,
      });

      if (!userPool.targetUserIds || !userPool.roundRobinKey) {
        throw new BadRequestException(
          "Không có user nào trong pool để assign task. Vui lòng chọn user cụ thể.",
        );
      }

      let selectedUserId: string | null = null;

      if (
        preferredAssignedUserId &&
        userPool.targetUserIds.includes(preferredAssignedUserId)
      ) {
        selectedUserId = preferredAssignedUserId;
        finalAssignedUserId = preferredAssignedUserId;
      } else {
        // Nếu không có preferredAssignedUserId hoặc không nằm trong targetUserIds, chạy round robin
        const selectedUser = await this.findNextUserForRoundRobin.execute({
          key: userPool.roundRobinKey,
          isActive: true,
          userIds: userPool.targetUserIds,
        });

        if (!selectedUser) {
          throw new BadRequestException(
            "Không có user active nào trong pool để assign task.",
          );
        }

        selectedUserId = selectedUser.id;
        finalAssignedUserId = selectedUser.id;
      }

      if (
        selectedUserId &&
        userPool.eligibleGroupIds &&
        userPool.eligibleGroupIds.length > 0
      ) {
        const { groupId } = await this.determineGroupUseCase.execute({
          userId: selectedUserId,
          groupIds: userPool.eligibleGroupIds,
          flowId: finalFlowId || null,
        });
        if (groupId) {
          finalGroupUserId = groupId;
        }
      }

      statusId = userPool.initialStatusResult?.statusId;

      // Tìm ads user từ channelId hoặc sourceId nếu chưa có adsUserId
      if (!finalAdsUserId) {
        if (dto.channelId) {
          // Facebook Page: lấy từ channel
          const adsUser = await this.findUserOwnerChannel.execute(dto.channelId);
          finalAdsUserId = adsUser?.id;
        } else if (
          (dto.sourceType === TelesalesTaskSourceType.HOTLINE ||
            dto.sourceType === TelesalesTaskSourceType.LADI_PAGE) &&
          dto.sourceId
        ) {
          // Hotline/Ladi Page: lấy từ flow data
          const flowData = await flowDataRepo.findOne({
            select: ["userId"],
            where: {
              id: dto.sourceId,
            },
          });
          finalAdsUserId = flowData?.userId;
        }
      }

      // Lấy thông tin user để thêm vào note nếu có
      let userInfo: { fullName?: string; username?: string } | null = null;
      if (dto.note && userId) {
        const user = await userRepo.findOne({
          where: { id: userId },
          select: ["id", "fullName", "username"],
        });
        userInfo = user
          ? {
            fullName: user.fullName || undefined,
            username: user.username || undefined,
          }
          : null;
      }

      // Xử lý notes nếu có note ban đầu
      // Chỉ tạo note nếu có userId (vì createdBy bắt buộc phải có)
      const notes =
        dto.note && userId
          ? [
            {
              content: dto.note,
              createdAt: new Date().toISOString(),
              createdBy: userId,
              fullName: userInfo?.fullName,
              username: userInfo?.username,
            },
          ]
          : [];

      // Tạo task với các field được khai báo rõ ràng
      const task = await taskRepo.save(
        taskRepo.create({
          phone: dto.phone,
          phones: phonesArray.length > 0 ? phonesArray : undefined,
          customerName: dto.customerName || undefined,
          customerId: customer?.id || undefined,
          assignedUserId: finalAssignedUserId,
          assignedAt: finalAssignedUserId ? new Date() : undefined, // Set assignedAt khi có assignedUserId
          assignedByUserId: dto.assignedByUserId || undefined,
          groupUserId: finalGroupUserId || undefined,
          flowId: finalFlowId || undefined,
          adsUserId: finalAdsUserId || undefined,
          isOldCustomer: hasDeliveredOrder || undefined,
          statusId: statusId || undefined,
          sourceType: dto.sourceType || undefined,
          isPendingInteraction: true,
          isComplete: false,
          notes,
          updatedBy: userId,
          metadata: {
            channelId: dto.channelId || null,
            providerId: dto.providerId || null,
            providerName: dto.providerName || null,
            sourceId: dto.sourceId || null,
            sourceType: dto.sourceType || null,
            flowName: flow?.name || null,
            duplicatePhoneSameChannel: metadata.duplicatePhoneSameChannel,
            duplicatePhoneDifferentChannel: metadata.duplicatePhoneDifferentChannel,
            duplicatePhoneSameFlow: metadata.duplicatePhoneSameFlow,
            duplicatePhoneDifferentFlow: metadata.duplicatePhoneDifferentFlow,
          },
        }),
      );

      // Ghi log tạo task (chỉ ghi nếu có userId) 

      await logRepo.save(
        logRepo.create({
          taskId: task.id,
          activityType: TelesalesActivityType.ASSIGNED,
          userId,
          description: TelesalesTaskLogMessage.TASK_CREATED,
          toStatusId: statusId || undefined,
        }),
      );
      return task;
    });
  }
}
