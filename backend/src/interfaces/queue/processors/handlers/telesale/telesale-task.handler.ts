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
  getLastPhoneFromVariants,
} from "src/common/helper/handle-phone-number.helper";
import { CustomersService } from "src/domains/customers/customers.service";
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
   * 1. Lấy được số điện thoại mới, thông tin pageId, conversationId, channelId, psid
   * 2. Kiểm tra với conversationId hoặc psid hoặc số điện thoại đã tồn tại task nào trong database chưa, 
   * task phải chưa complete, đang mở, chưa có đơn hàng
   * 3. Kiểm tra xem số điện thoại mới, cũ đã tồn tại bởi khách hàng nào trong database chưa
   * 4. Nếu task đã tồn tại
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
      const hasNewPhones = newPhones.length > 0;

      if (!hasNewPhones) {
        this.logger.warn("No new phone numbers provided in job data");
        return {
          ok: false,
          error: "No new phone numbers provided",
        };
      }

      // Handler quyết định: phone là số điện thoại cuối cùng trong newPhoneNumbers
      // Ưu tiên national, nếu không có thì dùng international, cuối cùng là raw
      const lastPhone = getLastPhoneFromVariants(newPhones);

      // Bước 1: Tìm customer theo phones, psid, hoặc conversationId
      const { customer } = await this.customersService.findAndUpdateCustomerByPhonesOrPsidOrConversationId(
        allPhones,
        psid,
        pageId,
        conversationId,
      );

      const isExistingCustomer = !!customer;
      const isOldCustomer = !!customer; // Đánh dấu là khách hàng cũ nếu tìm thấy customer

      // 2. Tìm task đã tồn tại cho conversation/user này
      // Tìm theo psid, conversationId, hoặc số điện thoại, chỉ lấy task chưa complete (is_complete = false)
      let existingTask =
        await this.telesalesService.findTaskByConversationIdOrPsidOrPhones(
          conversationId,
          psid,
          allPhones,
        );

      // Kiểm tra: nếu existingTask có customerId khác với customer tìm được, coi như không có task (tạo mới)
      if (existingTask && customer) {
        if (existingTask.customerId && existingTask.customerId !== customer.id) {
          this.logger.log(
            `Existing task ${existingTask.id} has different customerId (${existingTask.customerId} vs ${customer.id}), creating new task instead`,
          );
          existingTask = null; // Coi như không có task, sẽ tạo mới
        }
      }

      if (existingTask) {
        // 3a. Nếu đã có task, check xem assignedUserId hiện tại có thể nhận task không
        // PhoneNumberVariants đã là array format
        const existingPhones = ensurePhoneNumberVariants(existingTask.phones);
        // Merge allPhoneNumbers (cả mới và cũ) với phones hiện có
        const mergedPhones = mergePhoneNumberVariants(existingPhones, allPhones);

        // Merge metadata (tất cả các field đã có trong metadata)
        const mergedMetadata: typeof jobMetadata = {
          ...existingTask.metadata,
          ...jobMetadata, // jobMetadata đã có đầy đủ các field từ message
        };

        // Resolve user pool để check assignedUserId hiện tại
        // Truyền existingGroupUserId để chỉ chọn users thuộc group hiện tại (nếu có)
        const { targetUserIds, roundRobinKey, eligibleGroupIds } =
          await this.resolveUserPool(
            channelId,
            isExistingCustomer,
            existingTask.groupUserId || null,
          );

        // Check xem assignedUserId hiện tại có thể nhận task không
        let assignedUserId: string | null = existingTask.assignedUserId;
        let groupUserId = existingTask.groupUserId || null; // Giữ nguyên groupUserId hiện tại
        let shouldReassign = false;

        // Nếu không có user pool (không có flow hoặc không có user), không thể reassign
        if (!targetUserIds || !roundRobinKey) {
          // Giữ nguyên user hiện tại nếu user đó vẫn active
          if (assignedUserId) {
            const currentUser = await this.userRepository.findById(assignedUserId);
            if (!currentUser || !currentUser.isActive) {
              // User không còn active, nhưng không có pool để reassign
              this.logger.warn(
                `Task ${existingTask.id} assigned to inactive user ${assignedUserId}, but no user pool available for reassignment`,
              );
              // Vẫn update task với user cũ (có thể admin sẽ reassign sau)
            }
          } else {
            // assignedUserId là null, nhưng không có pool để assign
            this.logger.warn(
              `Task ${existingTask.id} has no assigned user, but no user pool available for assignment`,
            );
          }
        } else {
          // Có user pool, check và reassign nếu cần
          if (assignedUserId) {
            // Check user có active không
            const currentUser = await this.userRepository.findById(assignedUserId);
            const isUserActive = currentUser?.isActive === true;

            // Check user có trong targetUserIds không
            const isUserInPool = targetUserIds.includes(assignedUserId);

            // Check user có thuộc group hiện tại không (nếu task đã có groupUserId)
            // QUAN TRỌNG: Chỉ check nếu task đã có groupUserId, và check trực tiếp với group đó
            let isUserInCurrentGroup = true;
            if (groupUserId) {
              // Check trực tiếp user có thuộc group hiện tại không
              const userMembership = await this.groupMemberRepository.findOne({
                where: {
                  userId: assignedUserId,
                  groupId: groupUserId,
                },
                select: ["groupId"],
              });
              isUserInCurrentGroup = !!userMembership;
            }

            if (!isUserActive || !isUserInPool || !isUserInCurrentGroup) {
              shouldReassign = true;
            }
          } else {
            // assignedUserId là null, cần assign user mới
            shouldReassign = true;
          }

          // Nếu cần reassign, làm round robin
          if (shouldReassign) {
            const user = await this.userRepository.getNextUserForRoundRobin(
              roundRobinKey,
              {
                isActive: true,
                userIds: targetUserIds,
              },
            );

            if (!user) {
              this.logger.warn("No active user found for round robin reassignment");
              return {
                ok: false,
                error: "No active user available",
              };
            }

            assignedUserId = user.id;

            // CHỈ update groupUserId khi reassign user mới
            // Tìm group của user mới từ các groups trong flow
            if (eligibleGroupIds && eligibleGroupIds.length > 0) {
              const newUserGroup = await this.findUserGroupInFlow(
                user.id,
                eligibleGroupIds,
              );
              if (newUserGroup) {
                groupUserId = newUserGroup;
              } else {
                // Nếu không tìm thấy group, giữ nguyên group cũ (nếu có) hoặc để null
                groupUserId = existingTask.groupUserId || null;
              }
            }

            const previousUserId = existingTask.assignedUserId || "none";
            this.logger.log(
              `Reassigned task ${existingTask.id} from user ${previousUserId} to user ${assignedUserId}, group ${groupUserId || "none"}`,
            );
          }
          // Nếu không reassign, groupUserId vẫn giữ nguyên giá trị ban đầu (existingTask.groupUserId)
        }

        const updatedTask = await this.telesalesService.updateTask(
          existingTask.id,
          {
            phone: lastPhone, // Cập nhật số điện thoại cuối cùng
            phones: mergedPhones, // Merge với danh sách hiện có (array format)
            customerName: senderName || existingTask.customerName,
            assignedUserId: assignedUserId || null, // Có thể là user cũ, user mới sau khi reassign, hoặc null
            // CHỈ update groupUserId nếu có thay đổi (khi reassign) hoặc nếu task chưa có groupUserId
            groupUserId: groupUserId || undefined,
            // KHÔNG update flowId khi update task, giữ nguyên flowId hiện tại
            isOldCustomer: isOldCustomer, // Update isOldCustomer dựa trên việc tìm thấy customer
            metadata: mergedMetadata,
          },
          assignedUserId || undefined, // User để update task (có thể là user cũ, user mới, hoặc undefined nếu null)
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
        const { targetUserIds, roundRobinKey, eligibleGroupIds, flow, initialStatusResult } =
          await this.resolveUserPool(channelId, isExistingCustomer);

        // Nếu không có user pool (không có flow hoặc không có user), không thể tạo task
        if (!targetUserIds || !roundRobinKey) {
          this.logger.warn(
            `Cannot create task: no flow or user pool configured for channelId ${channelId}`,
          );
          return {
            ok: false,
            error: "No flow or user pool configured for this channel",
          };
        }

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

        // Tìm group của user được chọn từ các groups trong flow
        let groupUserId: string | null = null;
        if (eligibleGroupIds && eligibleGroupIds.length > 0) {
          groupUserId = await this.findUserGroupInFlow(user.id, eligibleGroupIds);
        }

        // Customer đã được tìm và cập nhật trong bước 1, không cần track lại

        // Tạo task mới
        // phone là số điện thoại cuối cùng từ newPhoneNumbers, phones là allPhoneNumbers (cả mới và cũ)
        const phonesPayload = allPhones;
        const receivedAt = jobMetadata?.receivedAt || new Date().toISOString();

        // Build metadata từ job data (tất cả các field đã có trong metadata)
        // Thêm flowId và flowName nếu có flow
        const taskMetadata: typeof jobMetadata = {
          ...jobMetadata, // jobMetadata đã có đầy đủ các field từ message
          receivedAt: receivedAt, // Đảm bảo receivedAt được set
          flowId: flow?.id || null, // Lưu flowId để truy vết
          flowName: flow?.name || null, // Lưu flowName để truy vết
        };

        const task = await this.telesalesService.createTask(
          {
            phone: lastPhone, // Số điện thoại cuối cùng (từ newPhoneNumbers hoặc job data)
            phones: phonesPayload, // Danh sách tất cả số điện thoại với đầy đủ định dạng
            customerName: senderName || undefined,
            assignedUserId: user.id, // User được assign task
            assignedByUserId: user.id, // System user assign task (có thể thay đổi sau)
            groupUserId: groupUserId || undefined, // Group ID của user được chọn
            flowId: flow?.id || null, // Flow ID từ channelId (mỗi channelId chỉ thuộc 1 flow)
            isOldCustomer: isOldCustomer, // Đánh dấu là khách hàng cũ nếu tìm thấy customer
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

  /**
   * Tìm group của một user từ các groups trong flow
   * Trả về groupId đầu tiên mà user thuộc về, hoặc null nếu không tìm thấy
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

  private async resolveUserPool(
    channelId?: string,
    isExistingCustomer?: boolean,
    existingGroupUserId?: string | null,
  ) {
    // Nếu không có channelId, không có flow để assign
    if (!channelId) {
      return {
        targetUserIds: null,
        roundRobinKey: null,
        eligibleGroupIds: null,
        flow: null,
        initialStatusResult: null,
      };
    }

    const flow =
      await this.channelAssignmentFlowService.findFlowByChannelId(channelId);

    // Nếu không có flow, không có user pool để assign
    if (!flow) {
      return {
        targetUserIds: null,
        roundRobinKey: null,
        eligibleGroupIds: null,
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
    let eligibleGroupIds: string[] = [];

    // Nếu có groupTypes trong config, filter users theo groupTypes
    if (initialStatusResult?.groupTypes && initialStatusResult.groupTypes.length > 0) {
      const allowedGroupTypes = new Set(initialStatusResult.groupTypes);

      // Filter groups theo groupType
      eligibleGroupIds = (flow.groups ?? [])
        .filter((fg) => {
          const groupType = (fg.group as any)?.type;
          return groupType && allowedGroupTypes.has(groupType);
        })
        .map((fg) => fg.groupId);

      if (eligibleGroupIds.length > 0) {
        // Query users từ các groups thỏa điều kiện
        const groupMembers = await this.groupMemberRepository.find({
          where: { groupId: In(eligibleGroupIds) },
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
    } else {
      // Không có groupTypes filter, lấy tất cả groups từ flow
      eligibleGroupIds = (flow.groups ?? []).map((fg) => fg.groupId);
    }

    // Nếu task đã có groupUserId, chỉ chọn users thuộc group đó
    if (existingGroupUserId && eligibleGroupIds.includes(existingGroupUserId)) {
      const groupMembers = await this.groupMemberRepository.find({
        where: {
          groupId: existingGroupUserId,
          userId: In(targetUserIds),
        },
        select: ["userId"],
      });

      const userIdsInGroup = new Set(
        groupMembers.map((m) => m.userId).filter(Boolean),
      );
      targetUserIds = targetUserIds.filter((id) => userIdsInGroup.has(id));
      eligibleGroupIds = [existingGroupUserId]; // Chỉ giữ lại group hiện tại
    }

    // Chỉ trả về user pool nếu có ít nhất 1 user
    if (targetUserIds.length > 0) {
      return {
        targetUserIds,
        roundRobinKey: `telesales_task_assignment:${flow.id}`,
        eligibleGroupIds,
        flow,
        initialStatusResult,
      };
    }

    // Không có user nào trong pool, không thể assign
    return {
      targetUserIds: null,
      roundRobinKey: null,
      eligibleGroupIds: null,
      flow: null,
      initialStatusResult: null,
    };
  }

}
