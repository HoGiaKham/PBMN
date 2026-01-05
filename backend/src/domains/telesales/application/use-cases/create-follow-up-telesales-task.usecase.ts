import { Inject, Injectable, Logger } from "@nestjs/common";
import { NotificationStatus } from "src/domains/notifications/application/enums/notification-status.enum";
import { NotificationType } from "src/domains/notifications/application/enums/notification-type.enum";
import { NotifyUserUseCase } from "src/domains/notifications/application/use-cases/notify-user.usecase";
import { TelesalesTaskRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesTaskEntity, TelesalesTaskMetadata } from "../../domain/entities/telesales-task.entity";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import { CreateFollowUpTaskParams } from "../dto/create-follow-up-telesales-task.dto";
import { DetermineCustomerUseCase } from "./determine-customer.usecase";
import { FindNextUserForRoundRobinUseCase } from "./find-next-user-for-round-robin.usecase";
import { ResolveUserPoolUseCase } from "./resolve-user-pool.usecase";
import { DetermineGroupUseCase } from "./determine-group.usecase";

@Injectable()
export class CreateFollowUpTelesalesTaskUseCase {
  private readonly logger = new Logger(CreateFollowUpTelesalesTaskUseCase.name);

  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    private readonly resolveUserPool: ResolveUserPoolUseCase,
    private readonly findNextUserForRoundRobin: FindNextUserForRoundRobinUseCase,
    private readonly notifyUserUseCase: NotifyUserUseCase,
    private readonly determineCustomerUseCase: DetermineCustomerUseCase,
    private readonly determineGroupUseCase: DetermineGroupUseCase,
  ) { }

  async execute({
    sourceTask,
    targetStatusId,
  }: CreateFollowUpTaskParams): Promise<TelesalesTaskEntity> {
    if (!sourceTask.flowId) {
      throw new Error("Cannot create follow-up task without flowId");
    }

    // ============================================
    // 1. CHUẨN BỊ DỮ LIỆU TỪ SOURCE TASK
    // ============================================
    // Extract phones và metadata từ source task
    const phones = sourceTask.phones || [];
    const metadata = sourceTask.metadata || {};
    const { conversationId, channelId, providerId } = metadata;

    // ============================================
    // 2. CHECK LẠI CUSTOMER THỰC TẾ
    // ============================================
    // Không lấy từ sourceTask.customerId, phải check lại từ database
    const { customer, hasDeliveredOrder } =
      await this.determineCustomerUseCase.execute({
        phones,
        flowId: sourceTask.flowId,
        providerId: providerId,
        conversationId: conversationId,
        channelId: channelId,
      });

    // Check lại isExistingCustomer và isOldCustomer dựa trên customer thực tế
    const isExistingCustomer = !!customer;
    const isOldCustomer = hasDeliveredOrder;
    const customerId = customer?.id;

    // ============================================
    // 3. RESOLVE USER POOL TỪ FLOW
    // ============================================
    // Resolve lại user pool với thông tin customer chính xác
    const userPool = await this.resolveUserPool.execute({
      flowId: sourceTask.flowId,
      isExistingCustomer,
      existingGroupUserId: sourceTask.groupUserId ?? undefined,
    })

    // return {} as TelesalesTaskEntity;

    if (!userPool) {
      throw new Error("Cannot create follow-up task without valid user pool");
    }

    const { targetUserIds, roundRobinKey, eligibleGroupIds } = userPool;
    const eligibleTargetUserIds = Array.isArray(targetUserIds) ? targetUserIds : [];
    const hasEligibleUserPool = eligibleTargetUserIds.length > 0;

    // ============================================
    // 6. ASSIGN USER VỚI LOGIC ƯU TIÊN
    // ============================================
    // Ưu tiên 1: preferredAssignedUserId nếu eligible
    // Ưu tiên 2: Round robin từ targetUserIds

    const preferredAssignedUserId: string | null = sourceTask.assignedUserId;
    let assignedUserId: string | null = null;
    let groupUserId: string | null = null;

    // Check xem preferred user có còn eligible không
    if (
      preferredAssignedUserId &&
      hasEligibleUserPool &&
      eligibleTargetUserIds.includes(preferredAssignedUserId)
    ) {
      // Preferred user eligible, dùng user đó
      assignedUserId = preferredAssignedUserId;
    } else {
      // Preferred user không eligible hoặc không có, dùng round robin
      if (hasEligibleUserPool && roundRobinKey) {
        const user = await this.findNextUserForRoundRobin.execute({
          key: roundRobinKey,
          isActive: true,
          userIds: eligibleTargetUserIds,
        });

        assignedUserId = user?.id || null;
      }
    }

    // ============================================
    // 7. TÌM GROUP CỦA USER ĐƯỢC ASSIGN
    // ============================================
    if (assignedUserId && eligibleGroupIds && eligibleGroupIds.length > 0) {
      const { groupId } = await this.determineGroupUseCase.execute({
        userId: assignedUserId,
        groupIds: eligibleGroupIds,
        flowId: sourceTask.flowId || null,
      });
      groupUserId = groupId;
    }

    // ============================================
    // 8. CHUẨN BỊ METADATA
    // ============================================
    const metadataClone: TelesalesTaskMetadata = sourceTask.metadata || {};
    metadataClone.isFollowUpTask = true;
    metadataClone.sourceTaskId = sourceTask.id;
    metadataClone.duplicatePhoneSameChannel = false;
    metadataClone.duplicatePhoneDifferentChannel = false;
    metadataClone.duplicatePhoneSameFlow = false;
    metadataClone.duplicatePhoneDifferentFlow = false;

    // ============================================
    // 9. TẠO TASK MỚI
    // ============================================
    if (!assignedUserId) {
      this.logger.error(
        "Không có user được assign cho follow-up task, userPool: " +
        JSON.stringify(userPool),
      );
      throw new Error("Cannot create follow-up task without assigned user");
    }

    const newTask = await this.taskRepository.create({
      phone: sourceTask.phone,
      phones: sourceTask.phones,
      customerName: sourceTask.customerName,
      customerId: customerId ?? undefined,
      assignedUserId,
      groupUserId: groupUserId,
      flowId: sourceTask.flowId,
      statusId: targetStatusId,
      actionId: null,
      isPendingInteraction: true,
      isComplete: false,
      isOldCustomer,
      sourceType: sourceTask.sourceType,
      metadata: metadataClone,
      adsUserId: sourceTask.adsUserId ?? undefined,
      schedulerMetadata: [],
      orderId: null,
    });

    // ============================================
    // 10. GỬI NOTIFICATION
    // ============================================
    if (assignedUserId) {
      try {
        await this.notifyUserUseCase.execute(assignedUserId, {
          type: NotificationType.INFO,
          status: NotificationStatus.DEFAULT,
          title: "Tác nghiệp telesale",
          content: `Bạn vừa nhận được liên hệ mới (follow-up): ${sourceTask.phone}${sourceTask.customerName ? ` - ${sourceTask.customerName}` : ""
            }`,
          meta: {
            taskId: newTask.id,
            phone: sourceTask.phone,
            customerName: sourceTask.customerName,
            status: newTask.status?.label || "Chưa có trạng thái",
            createdAt: newTask.createdAt,
          },
        });
      } catch (error: any) {
        this.logger.error(
          `Failed to send notification to user ${assignedUserId}: ${error.message}`,
        );
      }
    }

    return newTask;
  }
}
