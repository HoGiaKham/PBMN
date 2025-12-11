import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { NotificationStatus } from "src/domains/notifications/enums/notification-status.enum";
import { NotificationType } from "src/domains/notifications/enums/notification-type.enum";
import { NotificationService } from "src/domains/notifications/notifications.service";
import { UserGroupMemberEntity } from "src/domains/user-groups/entities/user-group-member.entity";
import { In, Repository } from "typeorm";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { CreateNewTaskDto } from "../dto/create-new-telesales-task.dto";
import { CreateTelesalesTaskUseCase } from "./create-telesales-task.usecase";
import { FindNextUserForRoundRobinUseCase } from "./find-next-user-for-round-robin.usecase";

@Injectable()
export class CreateNewTelesalesTaskUseCase {
  private readonly logger = new Logger(CreateNewTelesalesTaskUseCase.name);
  constructor(
    private readonly createTask: CreateTelesalesTaskUseCase,
    private readonly findNextUserForRoundRobin: FindNextUserForRoundRobinUseCase,
    private readonly notificationService: NotificationService,
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
  ) {}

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
    const eligibleTargetUserIds = Array.isArray(targetUserIds)
      ? targetUserIds
      : [];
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

    if (!assignedUserId) {
      this.logger.error(
        "Không có user được assign, userPool: " + JSON.stringify(userPool),
      );
      return null;
    }

    // ============================================
    // 4. TẠO TASK MỚI
    // ============================================
    const task = await this.createTask.execute(
      {
        phone: lastPhone,
        phones: allPhones,
        customerName: senderName || undefined,
        assignedUserId: assignedUserId || null,
        assignedByUserId: assignedUserId || undefined,
        groupUserId: groupUserId || undefined,
        flowId: flowId,
        customerId: customerId,
        isOldCustomer,
        statusId,
        sourceType,
        metadata: taskMetadata,
      },
      assignedUserId,
    );

    // ============================================
    // 5. GỬI NOTIFICATION ĐẾN USER ĐƯỢC ASSIGN
    // ============================================
    if (assignedUserId) {
      try {
        await this.notificationService.notifyUser(assignedUserId, {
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
