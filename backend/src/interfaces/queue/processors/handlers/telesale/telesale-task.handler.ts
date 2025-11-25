import { Injectable, Logger, Inject } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, In } from "typeorm";
import { Job } from "bullmq";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { TelesaleTaskJob } from "src/interfaces/queue/interfaces/telesale-jobs";
import { FindTelesalesTaskByConversationIdOrPsidOrPhonesUseCase } from "src/domains/telesales/application/use-cases/find-telesales-task-by-conversation-id-or-psid-or-phones.usecase";
import { UpdateTelesalesTaskUseCase } from "src/domains/telesales/application/use-cases/update-telesales-task.usecase";
import { CreateTelesalesTaskUseCase } from "src/domains/telesales/application/use-cases/create-telesales-task.usecase";
import { IUserRepository } from "src/domains/users/repositories/user.repository.interface";
import { UserRepositoryToken } from "src/shared/tokens/di.tokens";
import { NotificationService } from "src/domains/notifications/notifications.service";
import { NotificationType } from "src/domains/notifications/enums/notification-type.enum";
import { NotificationStatus } from "src/domains/notifications/enums/notification-status.enum";
import { TelesalesFlowAssignmentService } from "src/domains/telesale-flow/telesales-flow-assignment.service";
import {
  mergePhoneNumberVariants,
  ensurePhoneNumberVariants,
  getLastPhoneFromVariants,
} from "src/common/helper/handle-phone-number.helper";
import { CustomersService } from "src/domains/customers/customers.service";
import { UserGroupMemberEntity } from "src/domains/user-groups/entities/user-group-member.entity";
import { AssignTelesalesTaskUseCase } from "src/domains/telesales/application/use-cases/assign-telesales-task.usecase";

@Injectable()
export class TelesaleTaskHandler implements IJobHandler<TelesaleTaskJob> {
  private readonly logger = new Logger(TelesaleTaskHandler.name);

  readonly key = JOBS.TELESALE_TASK;

  constructor(
    private readonly findTaskByConversationIdOrPsidOrPhonesUseCase: FindTelesalesTaskByConversationIdOrPsidOrPhonesUseCase,
    private readonly taskUpdateUseCase: UpdateTelesalesTaskUseCase,
    private readonly taskCreationUseCase: CreateTelesalesTaskUseCase,
    @Inject(UserRepositoryToken)
    private readonly userRepository: IUserRepository,
    private readonly notificationService: NotificationService,
    private readonly channelAssignmentFlowService: TelesalesFlowAssignmentService,
    private readonly customersService: CustomersService,
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
    private readonly assignmentUseCase: AssignTelesalesTaskUseCase,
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
      this.logger.log(`Telesale task job started: ${JSON.stringify(data)}`);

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
      const extractedPhones = ensurePhoneNumberVariants(newPhoneNumbers); // Số điện thoại được trích xuất từ text hiện tại

      // Kiểm tra xem có số điện thoại được trích xuất không
      if (extractedPhones.length === 0) {
        this.logger.warn("No phone numbers extracted from message text");
        return {
          ok: false,
          error: "No phone numbers extracted from message",
        };
      }

      // Handler quyết định: phone là số điện thoại cuối cùng trong extractedPhones
      // Ưu tiên national, nếu không có thì dùng international, cuối cùng là raw
      const lastPhone = getLastPhoneFromVariants(extractedPhones);

      // Bước 1: Tìm customer theo phones, psid, hoặc conversationId
      const { customer } = await this.customersService.findAndUpdateCustomerByPhonesOrPsidOrConversationId(
        allPhones,
        psid,
        pageId,
        conversationId,
      );

      const isExistingCustomer = !!customer;
      const isOldCustomer = !!customer; // Đánh dấu là khách hàng cũ nếu tìm thấy customer

      // 2. Tìm task đã tồn tại cho conversation/user này (bao gồm cả task đã complete)
      // Tìm theo psid, conversationId, hoặc số điện thoại
      let existingTask =
        await this.findTaskByConversationIdOrPsidOrPhonesUseCase.execute(
          conversationId,
          psid,
          extractedPhones, // Sử dụng số điện thoại được trích xuất từ text hiện tại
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

      // Kiểm tra: nếu task đã hoàn tất (isComplete = true), tạo task mới thay vì update
      if (existingTask && existingTask.isComplete) {
        this.logger.log(
          `Existing task ${existingTask.id} is already completed, creating new task instead`,
        );
        existingTask = null; // Coi như không có task, sẽ tạo mới
      }

      // Kiểm tra: nếu task đã tồn tại nhưng không có flowId, không thể update task
      if (existingTask && !existingTask.flowId) {
        this.logger.warn("No flowId found for existing task");
        existingTask = null;
      }

      if (existingTask && existingTask.flowId) {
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
        const userPoolResult = await this.assignmentUseCase.executeResolveUserPool({
          flowId: existingTask.flowId,
          channelId,
          isExistingCustomer,
          existingGroupUserId: existingTask.groupUserId || null,
        });
        const { targetUserIds, roundRobinKey, eligibleGroupIds } = userPoolResult;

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

        const updatedTask = await this.taskUpdateUseCase.execute(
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
        const userPoolResult = await this.assignmentUseCase.executeResolveUserPool({
          channelId,
          isExistingCustomer,
        });
        const { targetUserIds, roundRobinKey, eligibleGroupIds, flow, initialStatusResult } = userPoolResult;
        console.log("targetUserIds", targetUserIds);
        console.log("roundRobinKey", roundRobinKey);

        // Khởi tạo các giá trị mặc định (có thể null)
        let assignedUserId: string | null = null;
        let groupUserId: string | null = null;
        let flowId: string | null = null;
        let statusId: string | undefined = undefined;

        // Set flowId và statusId nếu có flow
        if (flow) {
          flowId = flow.id;
          statusId = initialStatusResult?.statusId;
        }

        // Nếu có user pool (targetUserIds và roundRobinKey), thực hiện round robin assignment
        if (targetUserIds && roundRobinKey && targetUserIds.length > 0) {
          const user = await this.userRepository.getNextUserForRoundRobin(
            roundRobinKey,
            {
              isActive: true,
              userIds: targetUserIds,
            },
          );

          if (user) {
            assignedUserId = user.id;

            // Tìm group của user được chọn từ các groups trong flow
            if (eligibleGroupIds && eligibleGroupIds.length > 0) {
              groupUserId = await this.findUserGroupInFlow(user.id, eligibleGroupIds);
            }
          } else {
            this.logger.warn("No active user found for round robin assignment, creating task without assigned user");
          }
        } else {
          this.logger.warn(
            `No flow or user pool configured for channelId ${channelId}, creating task without assigned user and flow`,
          );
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
        };

        const task = await this.taskCreationUseCase.execute(
          {
            phone: lastPhone, // Số điện thoại cuối cùng (từ extractedPhones)
            phones: phonesPayload, // Danh sách tất cả số điện thoại với đầy đủ định dạng
            customerName: senderName || undefined,
            assignedUserId: assignedUserId || null, // User được assign task (có thể null)
            assignedByUserId: assignedUserId || undefined, // System user assign task (có thể undefined nếu không có user)
            groupUserId: groupUserId || undefined, // Group ID của user được chọn (có thể undefined)
            flowId: flowId || null, // Flow ID từ channelId (có thể null nếu không có flow)
            isOldCustomer: isOldCustomer, // Đánh dấu là khách hàng cũ nếu tìm thấy customer
            statusId: statusId, // Status ID từ flow config (có thể undefined)
            sourceType: sourceType, // Bắt buộc từ job data
            metadata: taskMetadata,
          },
          assignedUserId || "system", // User tạo task (dùng "system" nếu không có user)
        );

        this.logger.log(
          `Created telesale task ${task.id} for conversation ${conversationId || psid}, phone ${lastPhone}${assignedUserId ? `, assigned to user ${assignedUserId}` : ", no assigned user"}`,
        );

        // Gửi notification đến user được assign (chỉ khi có assignedUserId)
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
            this.logger.warn(
              `Failed to send notification to user ${assignedUserId}: ${error.message}`,
            );
            // Không throw error, chỉ log warning vì notification không phải critical
          }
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
}
