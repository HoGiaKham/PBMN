import { Inject, Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import { TelesalesTaskRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { ResolveUserPoolUseCase } from "./resolve-user-pool.usecase";
import { FindNextUserForRoundRobinUseCase } from "./find-next-user-for-round-robin.usecase";
import { NotifyUserUseCase } from "src/domains/notifications/application/use-cases/notify-user.usecase";
import { NotificationStatus } from "src/domains/notifications/application/enums/notification-status.enum";
import { NotificationType } from "src/domains/notifications/application/enums/notification-type.enum";
import { FindAndUpdateCustomerByPhonesOrPsidOrConversationIdUseCase } from "src/domains/customers/application/use-cases/find-and-update-customer-by-phones-or-psid-or-conversation-id.usecase";
import { UserGroupMemberEntity } from "src/domains/user-groups/domain/entities/user-group-member.entity";

interface CreateFollowUpTaskParams {
  sourceTask: TelesalesTaskEntity;
  targetStatusId: string;
  initiatedBy?: string;
}

@Injectable()
export class CreateFollowUpTelesalesTaskUseCase {
  private readonly logger = new Logger(CreateFollowUpTelesalesTaskUseCase.name);

  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    private readonly resolveUserPool: ResolveUserPoolUseCase,
    private readonly findNextUserForRoundRobin: FindNextUserForRoundRobinUseCase,
    private readonly notifyUserUseCase: NotifyUserUseCase,
    private readonly findAndUpdateCustomerByPhonesOrPsidOrConversationIdUseCase: FindAndUpdateCustomerByPhonesOrPsidOrConversationIdUseCase,
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
  ) {}

  async execute({
    sourceTask,
    targetStatusId,
  }: CreateFollowUpTaskParams): Promise<TelesalesTaskEntity> {
    // ============================================
    // 1. CHUẨN BỊ DỮ LIỆU TỪ SOURCE TASK
    // ============================================
    // Extract phones và metadata từ source task
    const phones = sourceTask.phones || [];
    const metadata = sourceTask.metadata || {};
    const { conversationId, psid, channelId } = metadata;
    const pageId = (metadata as any)?.pageId || channelId || undefined;

    // ============================================
    // 2. CHECK LẠI CUSTOMER THỰC TẾ
    // ============================================
    // Không lấy từ sourceTask.customerId, phải check lại từ database
    const { customer } =
      await this.findAndUpdateCustomerByPhonesOrPsidOrConversationIdUseCase.execute(
        phones,
        psid || undefined,
        pageId,
        conversationId || undefined,
      );

    // Check lại isExistingCustomer và isOldCustomer dựa trên customer thực tế
    const isExistingCustomer = !!customer;
    const isOldCustomer = !!customer;
    const customerId = customer?.id;

    // ============================================
    // 3. RESOLVE USER POOL TỪ FLOW
    // ============================================
    // Resolve lại user pool với thông tin customer chính xác
    const userPool = sourceTask.flowId
      ? await this.resolveUserPool.execute({
          flowId: sourceTask.flowId,
          isExistingCustomer,
          existingGroupUserId: sourceTask.groupUserId ?? undefined,
        })
      : null;

    if (!userPool) {
      throw new Error("Cannot create follow-up task without valid user pool");
    }

    const { targetUserIds, roundRobinKey, eligibleGroupIds } = userPool;
    const eligibleTargetUserIds = Array.isArray(targetUserIds)
      ? targetUserIds
      : [];
    const hasEligibleUserPool = eligibleTargetUserIds.length > 0;

    // ============================================
    // 4. TÌM PREFERRED ASSIGNED USER
    // ============================================
    // Logic tìm preferredAssignedUserId:
    // 1. Tìm task theo conversation (cùng page/channel)
    // 2. Nếu không có conversation, tìm task gần đây theo phones
    // 3. Nếu assignedUserId từ các task trên không eligible, tìm task gần đây khác có assignedUserId eligible
    let preferredAssignedUserId: string | null = null;

    // Step 1: Tìm task theo conversation (ưu tiên cao nhất vì cùng page)
    if (conversationId) {
      const taskByConversation =
        await this.taskRepository.findByConversationIdIncludeComplete(
          conversationId,
        );
      if (taskByConversation?.assignedUserId) {
        preferredAssignedUserId = taskByConversation.assignedUserId;
        this.logger.debug(
          `Found preferred user from conversation: ${preferredAssignedUserId}`,
        );
      }
    }

    // Step 2: Nếu chưa có preferred user, tìm theo phones
    if (!preferredAssignedUserId && phones.length > 0) {
      const phoneArray = phones.map((p) => ({
        international: p.international || "",
        national: p.national || "",
        raw: p.raw || "",
      }));

      const recentTasks = await this.taskRepository.findRecentTasksByPhones(
        phoneArray,
        10,
      );

      // Tìm task gần đây nhất có assignedUserId
      for (const task of recentTasks) {
        if (task.assignedUserId) {
          preferredAssignedUserId = task.assignedUserId;
          this.logger.debug(
            `Found preferred user from recent phone tasks: ${preferredAssignedUserId}`,
          );
          break;
        }
      }
    }

    // Step 3: Nếu preferred user không eligible, tìm task gần đây có assignedUserId eligible
    if (
      preferredAssignedUserId &&
      hasEligibleUserPool &&
      !eligibleTargetUserIds.includes(preferredAssignedUserId)
    ) {
      this.logger.debug(
        `Preferred user ${preferredAssignedUserId} not eligible, finding alternative...`,
      );

      // Tìm task gần đây (có thể khác channel) có assignedUserId eligible
      if (phones.length > 0) {
        const phoneArray = phones.map((p) => ({
          international: p.international || "",
          national: p.national || "",
          raw: p.raw || "",
        }));

        const recentTasks = await this.taskRepository.findRecentTasksByPhones(
          phoneArray,
          20,
        );

        // Tìm task có assignedUserId eligible
        for (const task of recentTasks) {
          if (
            task.assignedUserId &&
            eligibleTargetUserIds.includes(task.assignedUserId)
          ) {
            preferredAssignedUserId = task.assignedUserId;
            this.logger.debug(
              `Found eligible user from alternative tasks: ${preferredAssignedUserId}`,
            );
            break;
          }
        }
      }
    }

    // ============================================
    // 6. ASSIGN USER VỚI LOGIC ƯU TIÊN
    // ============================================
    // Ưu tiên 1: preferredAssignedUserId nếu eligible
    // Ưu tiên 2: Round robin từ targetUserIds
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
      this.logger.debug(`Using preferred user: ${assignedUserId}`);
    } else {
      // Preferred user không eligible hoặc không có, dùng round robin
      if (hasEligibleUserPool && roundRobinKey) {
        const user = await this.findNextUserForRoundRobin.execute({
          key: roundRobinKey,
          isActive: true,
          userIds: eligibleTargetUserIds,
        });

        if (user) {
          assignedUserId = user.id;
          this.logger.debug(`Using round robin user: ${assignedUserId}`);
        }
      }
    }

    // ============================================
    // 7. TÌM GROUP CỦA USER ĐƯỢC ASSIGN
    // ============================================
    if (assignedUserId && eligibleGroupIds && eligibleGroupIds.length > 0) {
      groupUserId = await this.findUserGroupInFlow(
        assignedUserId,
        eligibleGroupIds,
      );
    }

    // ============================================
    // 8. CHUẨN BỊ METADATA
    // ============================================
    const metadataClone = sourceTask.metadata
      ? JSON.parse(JSON.stringify(sourceTask.metadata))
      : {};

    // Thêm thông tin follow-up vào metadata
    metadataClone.isFollowUpTask = true;
    metadataClone.sourceTaskId = sourceTask.id;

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
      phones: sourceTask.phones
        ? JSON.parse(JSON.stringify(sourceTask.phones))
        : undefined,
      customerName: sourceTask.customerName,
      customerId: customerId ?? undefined,
      assignedUserId,
      groupUserId: groupUserId,
      flowId: sourceTask.flowId,
      statusId: targetStatusId,
      actionId: null,
      isPendingInteraction: true,
      isComplete: false,
      isOldCustomer, // Check lại từ customer thực tế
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
          content: `Bạn vừa nhận được liên hệ mới (follow-up): ${sourceTask.phone}${
            sourceTask.customerName ? ` - ${sourceTask.customerName}` : ""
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
