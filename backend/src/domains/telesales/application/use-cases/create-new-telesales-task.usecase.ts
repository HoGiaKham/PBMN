import { Injectable, Logger } from "@nestjs/common";
import { InjectDataSource, InjectRepository } from "@nestjs/typeorm";
import {
  PhoneNumberVariants,
  ensurePhoneNumberVariants,
} from "src/common/helper/handle-phone-number.helper";
import { NotificationStatus } from "src/domains/notifications/application/enums/notification-status.enum";
import { NotificationType } from "src/domains/notifications/application/enums/notification-type.enum";
import { NotifyUserUseCase } from "src/domains/notifications/application/use-cases/notify-user.usecase";
import { TelesalesFlowDataEntity } from "src/domains/telesales-flow-data/domain/entities/telesales-flow-data.entity";
import { UserGroupMemberEntity } from "src/domains/user-groups/domain/entities/user-group-member.entity";
import { TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";
import { DataSource, In, Repository } from "typeorm";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { CreateNewTaskDto } from "../dto/create-new-telesales-task.dto";
import { FindNextUserForRoundRobinUseCase } from "./find-next-user-for-round-robin.usecase";
import { FindUserOwnerChannelUseCase } from "src/domains/channels/application/use-cases/find-user-owner-channel.usecase";

@Injectable()
export class CreateNewTelesalesTaskUseCase {
  private readonly logger = new Logger(CreateNewTelesalesTaskUseCase.name);
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly findNextUserForRoundRobin: FindNextUserForRoundRobinUseCase,
    private readonly notifyUserUseCase: NotifyUserUseCase,
    private readonly findUserOwnerChannel: FindUserOwnerChannelUseCase,
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
  ) { }

  /**
   * Execute use case: Tạo task mới
   */
  async execute(dto: CreateNewTaskDto): Promise<TelesalesTaskEntity | null> {
    const {
      lastPhone,
      allPhones,
      senderName,
      customerId,
      isOldCustomer,
      sourceType,
      metadata,
      userPool,
      preferredAssignedUserId,
      adsUserId,
    } = dto;

    const {
      targetUserIds,
      roundRobinKey,
      eligibleGroupIds,
      flow,
      initialStatusResult,
    } = userPool;

    // ============================================
    // 1. KHỞI TẠO CÁC GIÁ TRỊ MẶC ĐỊNH
    // ============================================
    let assignedUserId: string | null = preferredAssignedUserId || null;
    let groupUserId: string | null = null;
    let flowId: string | null = null;
    let statusId: string | undefined = undefined;

    // Set flowId và statusId nếu có flow
    if (flow) {
      flowId = flow.id;
      statusId = initialStatusResult?.statusId;
    }

    // ============================================
    // 2. ASSIGN USER THEO ROUND ROBIN
    // ============================================
    // Nếu có user pool (targetUserIds và roundRobinKey), thực hiện round robin assignment
    const eligibleTargetUserIds = Array.isArray(targetUserIds) ? targetUserIds : [];
    const hasEligibleUserPool = eligibleTargetUserIds.length > 0;

    if (
      assignedUserId &&
      hasEligibleUserPool &&
      !eligibleTargetUserIds.includes(assignedUserId)
    ) {
      assignedUserId = null;
    }

    if (assignedUserId) {
      if (eligibleGroupIds && eligibleGroupIds.length > 0) {
        groupUserId = await this.findUserGroupInFlow(
          assignedUserId,
          eligibleGroupIds,
        );
      }
    } else if (hasEligibleUserPool && roundRobinKey) {
      const user = await this.findNextUserForRoundRobin.execute({
        key: roundRobinKey,
        isActive: true,
        userIds: eligibleTargetUserIds,
      });

      if (user) {
        assignedUserId = user.id;

        // Tìm group của user được chọn từ các groups trong flow
        if (eligibleGroupIds && eligibleGroupIds.length > 0) {
          groupUserId = await this.findUserGroupInFlow(
            user.id,
            eligibleGroupIds,
          );
        }
      }
    }

    // ============================================
    // 3. CHUẨN BỊ METADATA
    // ============================================
    const receivedAt = metadata?.receivedAt || new Date().toISOString();
    const taskMetadata: typeof metadata = {
      ...metadata,
      receivedAt,
    };

    // ============================================
    // 4. TẠO TASK MỚI
    // Cho phép tạo task ngay cả khi không có assignedUserId (assignedUserId có thể là null)
    // ============================================
    const task = await this.dataSource.transaction(async (manager) => {
      const taskRepo = manager.getRepository(TelesalesTaskEntity);
      const flowDataRepo = manager.getRepository(TelesalesFlowDataEntity);

      // Tìm ads user từ channelId nếu có channelId và chưa có adsUserId
      let finalAdsUserId: string | undefined = adsUserId;
      if (!finalAdsUserId) {
        if (metadata?.channelId) {
          const adsUser = await this.findUserOwnerChannel.execute(
            metadata.channelId,
          );
          finalAdsUserId = adsUser?.id;
        } else if (
          (sourceType === TelesalesTaskSourceType.HOTLINE ||
            sourceType === TelesalesTaskSourceType.LADI_PAGE) &&
          metadata?.sourceId
        ) {
          const adsUser = await flowDataRepo.findOne({
            select: ["userId"],
            where: {
              id: metadata.sourceId,
            },
          });
          finalAdsUserId = adsUser?.userId;
        }
      }

      // Xử lý phone number variants
      let phonesArray: PhoneNumberVariants = [];
      if (allPhones) {
        phonesArray = ensurePhoneNumberVariants(allPhones);
      }

      // Tạo task entity
      const task = await taskRepo.save(
        taskRepo.create({
          phone: lastPhone,
          phones: phonesArray.length > 0 ? phonesArray : undefined,
          customerName: senderName || undefined,
          assignedUserId: assignedUserId || null,
          assignedByUserId: assignedUserId || undefined,
          groupUserId: groupUserId || undefined,
          flowId: flowId || undefined,
          customerId: customerId || undefined,
          isOldCustomer,
          statusId: statusId || undefined,
          sourceType,
          adsUserId: finalAdsUserId || undefined,
          isPendingInteraction: true,
          isComplete: false,
          notes: [],
          metadata: {
            ...taskMetadata,
            channelId: metadata?.channelId || "",
            providerId: metadata?.providerId || "",
            providerName: metadata?.providerName || "",
            sourceId: metadata?.sourceId || "",
            sourceType: sourceType || metadata?.sourceType || "",
          },
        }),
      );

      return task;
    });

    // ============================================
    // 5. GỬI NOTIFICATION ĐẾN USER ĐƯỢC ASSIGN
    // ============================================
    if (assignedUserId) {
      try {
        await this.notifyUserUseCase.execute(assignedUserId, {
          type: NotificationType.INFO,
          status: NotificationStatus.DEFAULT,
          title: "Tác nghiệp telesale",
          content: `Bạn vừa nhận được liên hệ mới: ${lastPhone}${senderName || task.customerName ? ` - ${senderName || task.customerName}` : ""}`,
          meta: {
            taskId: task.id,
            phone: lastPhone,
            customerName: senderName || task.customerName,
            status: task.status?.label || "Chưa có trạng thái",
            createdAt: task.createdAt,
          },
        });
      } catch (error: any) {
        // Log error nhưng không throw vì notification không phải critical
        this.logger.error(
          `Failed to send notification to user ${assignedUserId}: ${error.message}`,
        );
      }
    }

    return task;
  }

  /**
   * Tìm group của một user từ các groups trong flow
   */
  private async findUserGroupInFlow(
    userId: string,
    flowGroupIds: string[],
  ): Promise<string | null> {
    if (flowGroupIds.length === 0) {
      return null;
    }

    const userMembership = await this.groupMemberRepository.findOne({
      where: {
        userId,
        groupId: In(flowGroupIds),
      },
      select: ["groupId"],
    });

    return userMembership?.groupId || null;
  }
}
