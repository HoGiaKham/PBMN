import { Injectable, Logger, Inject } from "@nestjs/common";
import { Job } from "bullmq";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { TelesaleTaskJob } from "src/interfaces/queue/interfaces/telesale-jobs";
import { TelesalesService } from "src/domains/telesales/telesales.service";
import { IUserRepository } from "src/domains/users/repositories/user.repository.interface";
import { UserRepositoryToken } from "src/shared/tokens/di.tokens";
import { NotificationService } from "src/domains/notifications/notifications.service";
import { NotificationType } from "src/domains/notifications/enums/notification-type.enum";
import { NotificationStatus } from "src/domains/notifications/enums/notification-status.enum";
import { TelesaleFlowAssignmentService } from "src/domains/telesale-flow/telesale-flow-assignment.service";
import { TelesaleFlowAssignmentEntity } from "src/domains/telesale-flow/entities/telesale-flow-assignment.entity";
import {
  mergePhoneNumberVariants,
  ensurePhoneNumberVariants,
} from "src/shared/types/phone-number-variants.type";

@Injectable()
export class TelesaleTaskHandler implements IJobHandler<TelesaleTaskJob> {
  private readonly logger = new Logger(TelesaleTaskHandler.name);

  readonly key = JOBS.TELESALE_TASK;

  constructor(
    private readonly telesalesService: TelesalesService,
    @Inject(UserRepositoryToken)
    private readonly userRepository: IUserRepository,
    private readonly notificationService: NotificationService,
    private readonly channelAssignmentFlowService: TelesaleFlowAssignmentService,
  ) {}

  /**
   * Job handler
   */
  async handle(job: Job<TelesaleTaskJob>) {
    try {
      const { data } = job;

      // Destructure các field từ job data
      const {
        allPhoneNumbers,
        newPhoneNumbers,
        sourceType,
        metadata: jobMetadata,
      } = data;

      // Lấy các field từ metadata khi cần (đã được chuyển vào metadata thay vì top-level)
      const senderName = jobMetadata?.senderName;
      const conversationId = jobMetadata?.conversationId || undefined;
      const channelId = jobMetadata?.channelId || undefined;
      const psid = jobMetadata?.psid || undefined;

      // Đảm bảo allPhoneNumbers và newPhoneNumbers có đầy đủ thông tin
      const allPhones = ensurePhoneNumberVariants(allPhoneNumbers);
      const newPhones = ensurePhoneNumberVariants(newPhoneNumbers);

      // Kiểm tra xem có số điện thoại mới không
      const hasNewPhones =
        newPhones.international.length > 0 ||
        newPhones.national.length > 0 ||
        newPhones.raw.length > 0;

      if (!hasNewPhones) {
        this.logger.warn("No new phone numbers provided in job data");
        return {
          ok: false,
          error: "No new phone numbers provided",
        };
      }

      // Handler quyết định: phone là số điện thoại cuối cùng trong newPhoneNumbers (international format)
      // Ưu tiên international, nếu không có thì dùng national, cuối cùng là raw
      const lastPhone =
        newPhones.international[newPhones.international.length - 1] ||
        newPhones.national[newPhones.national.length - 1] ||
        newPhones.raw[newPhones.raw.length - 1];

      const allPhoneNumbersList = [
        ...allPhones.international,
        ...allPhones.national,
      ];
      const isExistingCustomer = await this.telesalesService.isExistingCustomer(
        allPhoneNumbersList,
      );

      // 2. Tìm task đã tồn tại cho conversation/user này
      const existingTask =
        await this.telesalesService.findTaskByConversationIdOrPsid(
          conversationId,
          psid,
        );

      if (existingTask) {
        // 3a. Nếu đã có task, update phone và phones (merge với phones hiện có)
        const existingPhones = ensurePhoneNumberVariants(existingTask.phones);
        // Merge allPhoneNumbers (cả mới và cũ) với phones hiện có
        const mergedPhones = mergePhoneNumberVariants(existingPhones, allPhones);

        // Merge metadata (tất cả các field đã có trong metadata)
        const mergedMetadata: typeof jobMetadata = {
          ...existingTask.metadata,
          ...jobMetadata, // jobMetadata đã có đầy đủ các field từ message
        };

        const updatedTask = await this.telesalesService.updateTask(
          existingTask.id,
          {
            phone: lastPhone, // Cập nhật số điện thoại cuối cùng
            phones: mergedPhones, // Merge với danh sách hiện có
            customerName: senderName || existingTask.customerName,
            // customerId, groupUserId, adsUserId sẽ được handler select nếu cần
            metadata: mergedMetadata,
            // Giữ nguyên assignedUserId, không thay đổi user được assign
          },
          existingTask.assignedUserId, // User hiện tại của task (system user)
        );

        this.logger.log(
          `Updated telesale task ${updatedTask.id} for conversation ${conversationId || psid}, phone updated to ${lastPhone}`,
        );

        return {
          ok: true,
          result: {
            success: true,
            taskId: updatedTask.id,
            action: "updated",
            metadata: {
              phone: lastPhone,
              phones: mergedPhones,
            },
          },
        };
      } else {
        // 3b. Nếu chưa có task, chọn user theo round robin và tạo mới
        const { targetUserIds, roundRobinKey, flow } =
          await this.resolveUserPool(channelId);

        const initialStatusId =
          (await this.determineInitialStatusId(flow, isExistingCustomer)) ??
          undefined;

        const user = await this.userRepository.getNextUserForRoundRobin(
          roundRobinKey,
          {
            isActive: true,
            userIds: targetUserIds,
          },
        );

        if (!user) {
          this.logger.warn("No active user found for round robin assignment");
          return {
            ok: false,
            error: "No active user available",
          };
        }

        // Tạo task mới
        // phone là số điện thoại cuối cùng từ newPhoneNumbers, phones là allPhoneNumbers (cả mới và cũ)
        const phonesPayload = allPhones;
        const receivedAt =
          jobMetadata?.receivedAt || new Date().toISOString();

        // Build metadata từ job data (tất cả các field đã có trong metadata)
        // Thêm flowId và flowName nếu có flow
        const taskMetadata: typeof jobMetadata = {
          ...jobMetadata, // jobMetadata đã có đầy đủ các field từ message
          receivedAt: receivedAt, // Đảm bảo receivedAt được set
          source: jobMetadata?.source || "facebook-message",
          flowId: flow?.id || null, // Lưu flowId để truy vết
          flowName: flow?.name || null, // Lưu flowName để truy vết
        };

        const task = await this.telesalesService.createTask(
          {
            phone: lastPhone, // Số điện thoại cuối cùng (từ newPhoneNumbers hoặc job data)
            phones: phonesPayload, // Danh sách tất cả số điện thoại với đầy đủ định dạng
            customerName: senderName || undefined,
            // customerId, groupUserId, adsUserId sẽ được handler select nếu cần
            assignedUserId: user.id, // User được assign task
            assignedByUserId: user.id, // System user assign task (có thể thay đổi sau)
            statusId: initialStatusId,
            sourceType: sourceType, // Bắt buộc từ job data
            metadata: taskMetadata,
          },
          user.id, // User tạo task (system user)
        );

        this.logger.log(
          `Created telesale task ${task.id} for conversation ${conversationId || psid}, phone ${lastPhone}, assigned to user ${user.id}`,
        );

        // Gửi notification đến user được assign (lưu DB và gửi socket)
        try {
          await this.notificationService.notifyUser(String(user.id), {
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
          this.logger.warn(
            `Failed to send notification to user ${user.id}: ${error.message}`,
          );
          // Không throw error, chỉ log warning vì notification không phải critical
        }

        return {
          ok: true,
          result: {
            success: true,
            taskId: task.id,
            action: "created",
            metadata: {
              phone: lastPhone,
              phones: phonesPayload,
            },
          },
        };
      }
    } catch (error: any) {
      this.logger.error(
        `Telesale task job error - ${error.message}`,
        error.stack,
      );
      return {
        ok: false,
        error: error.message,
        metadata: {
          errorStack: error.stack,
        },
      };
    }
  }

  private async determineInitialStatusId(
    flow: TelesaleFlowAssignmentEntity | null,
    isExistingCustomer: boolean,
  ): Promise<string | null> {
    const config = flow?.initialStatusConfig;
    if (config) {
      if (isExistingCustomer && config.existingCustomerStatusId) {
        return config.existingCustomerStatusId;
      }
      if (!isExistingCustomer && config.newCustomerStatusId) {
        return config.newCustomerStatusId;
      }
      if (config.defaultStatusId) {
        return config.defaultStatusId;
      }
    }

    return this.telesalesService.resolveDefaultStatusId();
  }

  private async resolveUserPool(channelId?: string) {
    const defaultKey = "telesales_task_assignment";
    if (!channelId) {
      return {
        targetUserIds: undefined,
        roundRobinKey: defaultKey,
        flow: null,
      };
    }

    const flow =
      await this.channelAssignmentFlowService.findFlowByChannelId(channelId);

    if (flow && flow.assignedUserIds && flow.assignedUserIds.length > 0) {
      return {
        targetUserIds: flow.assignedUserIds,
        roundRobinKey: `${defaultKey}:${flow.id}`,
        flow,
      };
    }

    return {
      targetUserIds: undefined,
      roundRobinKey: defaultKey,
      flow: null,
    };
  }
}
