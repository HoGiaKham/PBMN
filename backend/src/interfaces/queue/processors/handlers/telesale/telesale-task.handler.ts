import { Injectable, Logger, Inject } from "@nestjs/common";
import { Job } from "bullmq";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { TelesaleTaskJob } from "src/interfaces/queue/interfaces/telesale-jobs";
import { TelesalesService } from "src/domains/telesales/telesales.service";
import { IUserRepository } from "src/domains/users/repositories/user.repository.interface";
import { UserRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";
import { NotificationService } from "src/domains/notifications/notifications.service";
import { NotificationType } from "src/domains/notifications/enums/notification-type.enum";
import { NotificationStatus } from "src/domains/notifications/enums/notification-status.enum";

@Injectable()
export class TelesaleTaskHandler implements IJobHandler<TelesaleTaskJob> {
  private readonly logger = new Logger(TelesaleTaskHandler.name);

  readonly key = JOBS.TELESALE_TASK;

  constructor(
    private readonly telesalesService: TelesalesService,
    @Inject(UserRepositoryToken)
    private readonly userRepository: IUserRepository,
    private readonly notificationService: NotificationService,
  ) {}

  /**
   * Job handler
   */
  async handle(job: Job<TelesaleTaskJob>) {
    try {
      const { data } = job;

      const {
        mid,
        channelId,
        pageId,
        phoneNumbers,
        newPhoneNumbers,
        text,
        senderName,
        psid,
        conversationId,
        metadata,
      } = data;

      if (!newPhoneNumbers || newPhoneNumbers.length === 0) {
        this.logger.warn("No new phone numbers provided in job data");
        return {
          ok: false,
          error: "No new phone numbers provided",
        };
      }

      // phoneNumbers là toàn bộ danh sách, newPhoneNumbers là số mới
      // phone là số điện thoại cuối cùng trong newPhoneNumbers

      // 1. Tìm initial status từ activity có isInitial = true
      const initialStatus = await this.telesalesService.getInitialStatus();
      if (!initialStatus) {
        this.logger.warn(
          "No initial status found. Please configure an activity with isInitial = true. Task will be created without status.",
        );
        // Không return error, tiếp tục tạo task với statusId = null
      }

      // 2. Tìm task đã tồn tại cho conversation/user này
      const existingTask =
        await this.telesalesService.findTaskByConversationIdOrPsid(
          conversationId,
          psid,
        );

      // phone là số điện thoại cuối cùng trong newPhoneNumbers (số mới nhất)
      const lastPhone = newPhoneNumbers[newPhoneNumbers.length - 1];

      if (existingTask) {
        // 3a. Nếu đã có task, update phone và phones (merge với phones hiện có)
        const existingPhones = existingTask.phones || [];
        // Merge phoneNumbers (toàn bộ danh sách) với phones hiện có
        const mergedPhones = [
          ...new Set([...existingPhones, ...(phoneNumbers || [])]),
        ];

        const updatedTask = await this.telesalesService.updateTask(
          existingTask.id,
          {
            phone: lastPhone, // Cập nhật số điện thoại cuối cùng
            phones: mergedPhones, // Merge với danh sách hiện có
            customerName: senderName || existingTask.customerName,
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
        const user = await this.userRepository.getNextUserForRoundRobin(
          "telesales_task_assignment",
          {
            isActive: true,
            // Có thể filter theo roleIds nếu cần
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
        // phone là số điện thoại cuối cùng trong newPhoneNumbers, phones là danh sách tất cả số điện thoại
        const task = await this.telesalesService.createTask(
          {
            phone: lastPhone, // Số điện thoại cuối cùng (từ newPhoneNumbers)
            phones: phoneNumbers || [], // Danh sách tất cả số điện thoại
            customerName: senderName || undefined,
            assignedUserId: user.id, // User được assign task
            assignedByUserId: user.id, // System user assign task (có thể thay đổi sau)
            statusId: initialStatus?.id || undefined, // Có thể null nếu không có initial status
            sourceType: TelesalesTaskSourceType.FACEBOOK_POST,
            metadata: {
              mid,
              channelId,
              pageId,
              psid,
              conversationId,
              text,
              ...metadata,
            },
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
              phones: phoneNumbers,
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
}
