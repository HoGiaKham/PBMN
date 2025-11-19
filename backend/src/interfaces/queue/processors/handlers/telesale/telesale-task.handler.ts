import { Injectable, Logger, Inject } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, In } from "typeorm";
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
import { TelesalesFlowAssignmentService } from "src/domains/telesale-flow/telesales-flow-assignment.service";
import { TelesalesFlowAssignmentEntity } from "src/domains/telesale-flow/entities/telesales-flow-assignment.entity";
import {
  mergePhoneNumberVariants,
  ensurePhoneNumberVariants,
} from "src/shared/types/phone-number-variants.type";
import { CustomersService } from "src/domains/customers/customers.service";
import { CustomerSourceMetadata } from "src/domains/customers/entities/customer.entity";
import { UserGroupType } from "src/shared/enums/user-group.enums";
import { UserGroupMemberEntity } from "src/domains/user-groups/entities/user-group-member.entity";

@Injectable()
export class TelesaleTaskHandler implements IJobHandler<TelesaleTaskJob> {
  private readonly logger = new Logger(TelesaleTaskHandler.name);

  readonly key = JOBS.TELESALE_TASK;

  constructor(
    private readonly telesalesService: TelesalesService,
    @Inject(UserRepositoryToken)
    private readonly userRepository: IUserRepository,
    private readonly notificationService: NotificationService,
    private readonly channelAssignmentFlowService: TelesalesFlowAssignmentService,
    private readonly customersService: CustomersService,
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
  ) { }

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
      const pageId = (jobMetadata as any)?.pageId || channelId || undefined; // PageId có thể từ metadata hoặc channelId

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
        newPhones.national[newPhones.national.length - 1] ||
        newPhones.international[newPhones.international.length - 1] ||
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
        const { targetUserIds, roundRobinKey, flow, initialStatusResult } =
          await this.resolveUserPool(channelId, isExistingCustomer);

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

        // Check và update customer tracking
        await this.trackCustomer(allPhones, psid, pageId, conversationId);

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
            statusId: initialStatusResult?.statusId,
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

  private async determineInitialStatus(
    flow: TelesalesFlowAssignmentEntity | null,
    isExistingCustomer: boolean,
  ): Promise<{ statusId: string; groupTypes?: UserGroupType[] } | null> {
    const config = flow?.initialStatusConfig;
    if (config) {
      let statusItem: { statusId: string; groupTypes?: UserGroupType[] } | null = null;
      
      if (isExistingCustomer && config.existingCustomer) {
        statusItem = {
          statusId: config.existingCustomer.statusId,
          groupTypes: config.existingCustomer.groupTypes,
        };
      } else if (!isExistingCustomer && config.newCustomer) {
        statusItem = {
          statusId: config.newCustomer.statusId,
          groupTypes: config.newCustomer.groupTypes,
        };
      } else if (config.default) {
        statusItem = {
          statusId: config.default.statusId,
          groupTypes: config.default.groupTypes,
        };
      }

      if (statusItem) {
        return statusItem;
      }
    }

    const defaultStatusId = await this.telesalesService.resolveDefaultStatusId();
    if (defaultStatusId) {
      return { statusId: defaultStatusId };
    }

    return null;
  }

  private async resolveUserPool(
    channelId?: string,
    isExistingCustomer?: boolean,
  ) {
    const defaultKey = "telesales_task_assignment";
    if (!channelId) {
      return {
        targetUserIds: undefined,
        roundRobinKey: defaultKey,
        flow: null,
        initialStatusResult: null,
      };
    }

    const flow =
      await this.channelAssignmentFlowService.findFlowByChannelId(channelId);

    if (!flow) {
      return {
        targetUserIds: undefined,
        roundRobinKey: defaultKey,
        flow: null,
        initialStatusResult: null,
      };
    }

    // Xác định groupTypes từ initialStatusConfig
    const initialStatusResult = await this.determineInitialStatus(
      flow,
      isExistingCustomer ?? false,
    );

    let targetUserIds = flow.assignedUserIds ?? [];

    // Nếu có groupTypes trong config, filter users theo groupTypes
    if (initialStatusResult?.groupTypes && initialStatusResult.groupTypes.length > 0) {
      const allowedGroupTypes = new Set(initialStatusResult.groupTypes);
      
      // Filter groups theo groupType
      const filteredGroupIds = (flow.groups ?? [])
        .filter((fg) => {
          const groupType = (fg.group as any)?.type;
          return groupType && allowedGroupTypes.has(groupType);
        })
        .map((fg) => fg.groupId);

      if (filteredGroupIds.length > 0) {
        // Query users từ các groups thỏa điều kiện
        const groupMembers = await this.groupMemberRepository.find({
          where: { groupId: In(filteredGroupIds) },
          select: ["userId", "groupId"],
        });

        const filteredUserIds = new Set<string>();
        groupMembers.forEach((member) => {
          if (member.userId) {
            filteredUserIds.add(member.userId);
          }
        });

        // Intersect với assignedUserIds của flow
        targetUserIds = targetUserIds.filter((id) => filteredUserIds.has(id));
      } else {
        // Không có group nào thỏa điều kiện, không có user nào
        targetUserIds = [];
      }
    }

    if (targetUserIds.length > 0) {
      return {
        targetUserIds,
        roundRobinKey: `${defaultKey}:${flow.id}`,
        flow,
        initialStatusResult,
      };
    }

    return {
      targetUserIds: undefined,
      roundRobinKey: defaultKey,
      flow: null,
      initialStatusResult: null,
    };
  }

  /**
   * Track customer theo số điện thoại hoặc PSID
   * - Nếu tìm thấy customer theo số điện thoại: cập nhật metadata.sources
   * - Nếu tìm thấy customer theo PSID: cập nhật phones
   */
  private async trackCustomer(
    phones: ReturnType<typeof ensurePhoneNumberVariants>,
    psid?: string,
    pageId?: string,
    conversationId?: string,
  ): Promise<void> {
    try {
      if (!psid && (!phones.international.length && !phones.national.length && !phones.raw.length)) {
        // Không có thông tin để track
        return;
      }

      // Tìm customer theo phone hoặc psid
      const customer = await this.customersService.findCustomerByPhoneOrPsid(
        phones,
        psid,
      );

      if (!customer) {
        // Không tìm thấy customer, không cần track
        return;
      }

      // Kiểm tra xem customer được tìm thấy theo cách nào
      const foundByPsid = psid && customer.psid === psid;
      const foundByPhone = !foundByPsid;

      if (foundByPhone && pageId && conversationId && psid) {
        // Tìm thấy customer theo số điện thoại
        // Cập nhật metadata.sources để track các page mà customer đã nhắn tin
        const sourceMetadata: CustomerSourceMetadata = {
          pageId,
          conversationId,
          psid,
        };

        await this.customersService.updateCustomerMetadataWithSource(
          customer.id,
          sourceMetadata,
        );

        this.logger.log(
          `Updated customer ${customer.id} metadata with new source: pageId=${pageId}, conversationId=${conversationId}`,
        );
      } else if (foundByPsid && phones.international.length + phones.national.length > 0) {
        // Tìm thấy customer theo PSID
        // Cập nhật phones với số điện thoại mới
        await this.customersService.updateCustomerPhones(customer.id, phones);

        this.logger.log(
          `Updated customer ${customer.id} phones with new phone numbers`,
        );
      }
    } catch (error: any) {
      // Log error nhưng không throw để không ảnh hưởng đến flow chính
      this.logger.warn(
        `Failed to track customer: ${error.message}`,
        error.stack,
      );
    }
  }
}
