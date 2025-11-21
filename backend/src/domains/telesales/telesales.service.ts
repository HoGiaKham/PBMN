import {
  Injectable,
  NotFoundException,
  Inject,
  BadRequestException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TelesalesTaskEntity } from "./entities/telesales-task.entity";
import { TelesalesTaskActivityEntity } from "./entities/telesales-task-activity.entity";
import { TelesalesTaskLogEntity } from "./entities/telesales-task-log.entity";
import { TelesalesTaskStatusEntity } from "./entities/telesales-task-status.entity";
import { ITelesalesTaskRepository } from "./repositories/telesales-task.repository.interface";
import { ITelesalesTaskActivityRepository } from "./repositories/telesales-task-activity.repository.interface";
import { ITelesalesTaskLogRepository } from "./repositories/telesales-task-log.repository.interface";
import {
  TelesalesTaskRepositoryToken,
  TelesalesTaskActivityRepositoryToken,
  TelesalesTaskLogRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { CreateTelesalesTaskDto } from "./dto/create-telesales-task.dto";
import { UpdateTelesalesTaskDto } from "./dto/update-telesales-task.dto";
import { SearchTelesalesTaskDto } from "./dto/search-telesales-task.dto";
import { UpdateTaskStatusDto } from "./dto/update-task-status.dto";
import { AddTaskNoteDto } from "./dto/add-task-note.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { TelesalesActivityType } from "src/shared/enums/telesales.enums";
import { buildPhoneVariantsFromList } from "src/common/helper/handle-phone-number.helper";
import {
  EMPTY_PHONE_NUMBER_VARIANTS,
  PhoneNumberVariants,
} from "src/shared/types/phone-number-variants.type";
import { CustomerEntity } from "../customers/entities/customer.entity";
import { TelesalesFlowAssignmentEntity } from "../telesale-flow/entities/telesales-flow-assignment.entity";
import { TelesalesFlowAssignmentGroupEntity } from "../telesale-flow/entities/telesales-flow-assignment-group.entity";
import { UserGroupEntity } from "../user-groups/entities/user-group.entity";
import { UserGroupMemberEntity } from "../user-groups/entities/user-group-member.entity";
import { UserGroupRole } from "src/shared/enums/user-group.enums";
import { In } from "typeorm";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { TelesalesUserSettingsResponseDto } from "./dto/telesales-user-settings-response.dto";
import { TelesalesTaskActionEntity } from "./entities/telesales-task-action.entity";
import { TelesaleProducer } from "src/interfaces/queue/producers/telesale.producer";
import { ScheduledAction } from "./entities/telesales-task-activity.entity";
import { ScheduledActionMetadata } from "./entities/telesales-task.entity";
import { TelesalesTaskSchedulerService } from "./services/telesales-task-scheduler.service";
import {
  TaskStatisticsResponseDto,
  TaskStatisticsByStatus,
} from "./dto/task-statistics-response.dto";

@Injectable()
export class TelesalesService {
  private readonly settingsCacheTag = "telesales-user-settings";

  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    @Inject(TelesalesTaskActivityRepositoryToken)
    private readonly activityRepository: ITelesalesTaskActivityRepository,
    @Inject(TelesalesTaskLogRepositoryToken)
    private readonly logRepository: ITelesalesTaskLogRepository,
    @InjectRepository(TelesalesTaskStatusEntity)
    private readonly statusRepository: Repository<TelesalesTaskStatusEntity>,
    @InjectRepository(CustomerEntity)
    private readonly customerRepository: Repository<CustomerEntity>,
    @InjectRepository(TelesalesFlowAssignmentEntity)
    private readonly flowRepository: Repository<TelesalesFlowAssignmentEntity>,
    @InjectRepository(TelesalesFlowAssignmentGroupEntity)
    private readonly flowGroupRepository: Repository<TelesalesFlowAssignmentGroupEntity>,
    @InjectRepository(UserGroupEntity)
    private readonly groupRepository: Repository<UserGroupEntity>,
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
    @InjectRepository(TelesalesTaskActivityEntity)
    private readonly activityEntityRepository: Repository<TelesalesTaskActivityEntity>,
    @InjectRepository(TelesalesTaskActionEntity)
    private readonly actionRepository: Repository<TelesalesTaskActionEntity>,
    private readonly cacheService: CacheService,
    private readonly telesaleProducer: TelesaleProducer,
    private readonly schedulerService: TelesalesTaskSchedulerService,
  ) { }

  /**
   * Search tasks với các filter
   * Logic:
   * - Đối với group mà user chỉ là MEMBER: chỉ lấy task của chính user đó
   * - Đối với group mà user là LEADER/MANAGER: lấy tất cả task của tất cả thành viên trong group
   */
  async searchTasks(
    userId: string,
    dto: SearchTelesalesTaskDto,
  ): Promise<PaginatedResult<TelesalesTaskEntity>> {
    // Lấy tất cả memberships của user trong các groups
    const userMemberships = await this.groupMemberRepository.find({
      where: { userId },
    });

    // Phân loại groups theo role của user
    const memberGroupIds: string[] = []; // Groups mà user chỉ là MEMBER
    const leaderGroupIds: string[] = []; // Groups mà user là LEADER hoặc MANAGER

    for (const membership of userMemberships) {
      if (membership.role === UserGroupRole.MEMBER) {
        memberGroupIds.push(membership.groupId);
      } else if (
        membership.role === UserGroupRole.LEAD ||
        membership.role === UserGroupRole.MANAGER
      ) {
        leaderGroupIds.push(membership.groupId);
      }
    }

    // Nếu user không thuộc group nào, fallback về logic cũ: chỉ lấy task của chính user
    const hasGroupMemberships =
      memberGroupIds.length > 0 || leaderGroupIds.length > 0;

    // Nếu có group memberships, sử dụng logic mới với group filtering
    // Nếu không có, fallback về logic cũ với assignedUserId
    const result = await this.taskRepository.findAll({
      phone: dto.phone,
      customerName: dto.customerName,
      status: dto.status,
      statusId: dto.statusId,
      statusIds: dto.statusIds,
      // Chỉ truyền assignedUserId nếu không có group filtering
      // Nếu có group filtering, assignedUserId sẽ bị override bởi group logic
      assignedUserId: hasGroupMemberships ? undefined : dto.assignedUserId,
      adsUserId: dto.adsUserId,
      sourceType: dto.sourceType,
      search: dto.search,
      page: dto.page,
      limit: dto.limit,
      // Group-based filtering
      memberGroupIds: memberGroupIds.length > 0 ? memberGroupIds : undefined,
      leaderGroupIds: leaderGroupIds.length > 0 ? leaderGroupIds : undefined,
      userId: hasGroupMemberships ? userId : undefined,
    });

    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }

  /**
   * Xem chi tiết task
   */
  async findTaskById(id: string): Promise<TelesalesTaskEntity> {
    const task = await this.taskRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`TelesalesTask with id ${id} not found`);
    }
    return task;
  }

  /**
   * Tạo task mới
   */
  async createTask(
    dto: CreateTelesalesTaskDto,
    userId: string,
  ): Promise<TelesalesTaskEntity> {
    const statusId =
      dto.statusId ?? (await this.resolveDefaultStatusId()) ?? undefined;

    const resolvedPhones: PhoneNumberVariants =
      dto.phones ||
      (dto.phone
        ? buildPhoneVariantsFromList([dto.phone])
        : EMPTY_PHONE_NUMBER_VARIANTS);

    const task = await this.taskRepository.create({
      ...dto,
      statusId,
      isPendingInteraction: true,
      isComplete: false,
      notes: [],
      // Nếu không có phones, khởi tạo với phone hiện tại
      phones: resolvedPhones,
      updatedBy: userId, // User tạo task
    });

    // Ghi log tạo task
    await this.logRepository.create({
      taskId: task.id,
      activityType: TelesalesActivityType.ASSIGNED,
      userId,
      description: `Task được tạo`,
      toStatusId: statusId || undefined,
    });

    return task;
  }

  /**
   * Cập nhật task
   */
  async updateTask(
    id: string,
    dto: UpdateTelesalesTaskDto,
    userId: string,
  ): Promise<TelesalesTaskEntity> {
    const task = await this.taskRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`TelesalesTask with id ${id} not found`);
    }

    // Thêm updatedBy vào dto
    const updateData = {
      ...dto,
      updatedBy: userId,
    };

    const updatedTask = await this.taskRepository.update(id, updateData);

    // Ghi log cập nhật
    await this.logRepository.create({
      taskId: id,
      activityType: TelesalesActivityType.UPDATED,
      userId,
      description: "Task được cập nhật",
      metadata: { changes: dto },
    });

    return updatedTask;
  }

  /**
   * Cập nhật trạng thái task (workflow)
   */
  async updateTaskStatus(
    id: string,
    dto: UpdateTaskStatusDto,
    userId?: string,
    isSchedule?: boolean,
  ): Promise<TelesalesTaskEntity> {
    const task = await this.taskRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`TelesalesTask with id ${id} not found`);
    }

    const activity = await this.activityRepository.findById(dto.activityId);
    if (!activity) {
      throw new NotFoundException(
        `Activity with id ${dto.activityId} not found`,
      );
    }

    const currentStatusId = task.statusId ?? null;
    const expectedFromStatus = activity.fromStatusId ?? null;
    if (expectedFromStatus !== currentStatusId) {
      const statusLabel = task.status?.label || "chưa có trạng thái";
      throw new BadRequestException(
        `Hành động không hợp lệ cho trạng thái ${statusLabel}`,
      );
    }

    const targetStatus =
      activity.toStatus ||
      (await this.statusRepository.findOne({
        where: { id: activity.toStatusId },
      }));

    if (!targetStatus) {
      throw new NotFoundException(
        `Status with id ${activity.toStatusId} not found`,
      );
    }

    // Reset schedulerMetadata và cancel các scheduled actions cũ khi user update status thủ công
    if (task.schedulerMetadata && task.schedulerMetadata.length > 0) {
      // Cancel các jobs cũ dựa trên jobId trong metadata
      for (const schedulerMeta of task.schedulerMetadata) {
        if (schedulerMeta.jobId) {
          try {
            await this.schedulerService.cancelScheduledActionByJobId(
              schedulerMeta.jobId,
            );
          } catch (error: any) {
            // Log error nhưng không throw để không ảnh hưởng đến việc update status chính
            console.error(
              `Failed to cancel scheduled action job ${schedulerMeta.jobId}: ${error.message}`,
            );
          }
        }
      }
    }

    // Chuẩn bị schedulerMetadata cho các scheduled actions mới
    const schedulerMetadata: ScheduledActionMetadata[] = [];

    await this.logRepository.create({
      taskId: id,
      activityType: TelesalesActivityType.STATUS_TRANSITION,
      userId,
      fromStatusId: currentStatusId || undefined,
      toStatusId: activity.toStatusId,
      description:
        dto.description ||
        `Thực hiện hành động ${activity.action?.label || "không xác định"
        } để chuyển trạng thái`,
      metadata: isSchedule ? {
        isSchedule: isSchedule,
      } : undefined,
    });

    // Schedule các actions tự động nếu activity có scheduledActions trong metadata
    if (activity.metadata?.scheduledActions) {
      const scheduledActions = activity.metadata.scheduledActions.filter(
        (action: ScheduledAction) => action.isActive !== false,
      );

      if (scheduledActions.length > 0) {
        const currentTime = new Date();
        // Enqueue từng scheduled action với delay tương ứng và lưu vào schedulerMetadata
        for (const scheduledAction of scheduledActions) {
          try {
            // Enqueue và lấy job object để lấy jobId
            const job = await this.telesaleProducer.enqueueScheduledAction(
              {
                taskId: id,
                activityId: activity.id,
                actionId: scheduledAction.id,
                fromStatusId: activity.toStatusId, // Trạng thái mới sau khi chuyển
                targetStatusId: scheduledAction.targetStatusId,
                userId: userId,
              },
              scheduledAction.delayMs,
            );

            // Lấy jobId từ job object
            const jobId = job.id?.toString() || `telesale_scheduled_action:${id}:${activity.id}:${scheduledAction.id}`;

            // Tính toán thời gian sẽ thực hiện (current time + delayMs)
            const scheduledTime = new Date(
              currentTime.getTime() + scheduledAction.delayMs,
            );

            // Lưu vào schedulerMetadata với jobId
            schedulerMetadata.push({
              scheduler: scheduledAction.id, // actionId
              jobId, // Job ID từ BullMQ để có thể cancel sau
              time: scheduledTime.toISOString(),
              delayMs: scheduledAction.delayMs, 
              activityId: activity.id,
              actionId: scheduledAction.id,
              fromStatusId: activity.toStatusId,
              targetStatusId: scheduledAction.targetStatusId,
            });
          } catch (error: any) {
            // Log error nhưng không throw để không ảnh hưởng đến việc update status chính
            console.error(
              `Failed to schedule action ${scheduledAction.id} for task ${id}: ${error.message}`,
            );
          }
        }

      }
    }

    // Update task với schedulerMetadata (có thể là rỗng nếu không có scheduled actions)
    const updatedTask = await this.taskRepository.update(id, {
      statusId: activity.toStatusId,
      actionId: activity.actionId,
      isPendingInteraction: false,
      isComplete: Boolean(targetStatus.metadata?.isComplete),
      updatedBy: userId,
      schedulerMetadata, // Có thể là mảng rỗng hoặc chứa scheduled actions
    });

    return updatedTask;
  }

  /**
   * Thêm note vào task
   */
  async addTaskNote(
    id: string,
    dto: AddTaskNoteDto,
    userId: string,
  ): Promise<TelesalesTaskEntity> {
    const task = await this.taskRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`TelesalesTask with id ${id} not found`);
    }

    const notes = task.notes || [];
    const newNote = {
      content: dto.content,
      createdAt: new Date().toISOString(),
      createdBy: userId,
    };

    notes.push(newNote);

    const updatedTask = await this.taskRepository.update(id, {
      notes,
      updatedBy: userId,
    });

    // Ghi log thêm note
    await this.logRepository.create({
      taskId: id,
      activityType: TelesalesActivityType.NOTE_ADDED,
      userId,
      description: `Thêm note: ${dto.content.substring(0, 100)}...`,
    });

    return updatedTask;
  }

  /**
   * Lấy danh sách activities có thể thực hiện từ trạng thái hiện tại của task
   */
  async getAvailableActivities(
    taskId: string,
  ): Promise<TelesalesTaskActivityEntity[]> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new NotFoundException(`TelesalesTask with id ${taskId} not found`);
    }

    // Nếu task chưa có statusId, trả về empty array
    if (!task.statusId) {
      return [];
    }

    return this.activityRepository.findByFromStatusId(task.statusId ?? null);
  }

  /**
   * Lấy logs của task
   */
  async getTaskLogs(taskId: string): Promise<TelesalesTaskLogEntity[]> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new NotFoundException(`TelesalesTask with id ${taskId} not found`);
    }

    return this.logRepository.findByTaskId(taskId);
  }

  /**
   * Xóa scheduled action khỏi schedulerMetadata sau khi đã thực hiện
   */
  async removeScheduledActionFromMetadata(
    taskId: string,
    jobId: string,
    actionId: string,
    activityId: string,
  ): Promise<void> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new NotFoundException(`TelesalesTask with id ${taskId} not found`);
    }

    if (!task.schedulerMetadata || task.schedulerMetadata.length === 0) {
      return;
    }

    // Lọc bỏ scheduled action đã thực hiện (match theo jobId hoặc actionId + activityId)
    const updatedSchedulerMetadata = task.schedulerMetadata.filter(
      (meta) =>
        meta.jobId !== jobId &&
        !(meta.actionId === actionId && meta.activityId === activityId),
    );

    // Cập nhật lại schedulerMetadata
    await this.taskRepository.update(taskId, {
      schedulerMetadata: updatedSchedulerMetadata,
    });
  }

  /**
   * Update task status trực tiếp cho scheduler (không qua activity workflow)
   * Chỉ update statusId, actionId = null, isPendingInteraction = true
   */
  async schedulerUpdate(
    taskId: string,
    targetStatusId: string,
    userId?: string,
  ): Promise<TelesalesTaskEntity> {

    // Update trực tiếp: statusId = targetStatusId, actionId = null, isPendingInteraction = true
    const updatedTask = await this.taskRepository.update(taskId, {
      statusId: targetStatusId,
      actionId: null,
      isPendingInteraction: true,
      updatedBy: userId,
    });

    return updatedTask;
  }

  /**
   * Ghi log về việc scheduled action đã được thực hiện
   */
  async logScheduledActionExecution(
    taskId: string,
    userId: string | null | undefined,
    metadata: {
      actionId: string;
      activityId: string;
      fromStatusId: string;
      toStatusId: string;
      delayMs: number;
      executedAt: string;
    },
  ): Promise<void> {
    await this.logRepository.create({
      taskId,
      activityType: TelesalesActivityType.STATUS_TRANSITION,
      userId: userId || null,
      fromStatusId: metadata.fromStatusId,
      toStatusId: metadata.toStatusId,
      description: `Tự động chuyển trạng thái sau ${metadata.delayMs / 1000}s (scheduled action)`,
      isScheduler: true,
      metadata: {
        scheduledAction: {
          actionId: metadata.actionId,
          activityId: metadata.activityId,
          executedAt: metadata.executedAt,
        },
      },
    });
  }

  /**
   * Xóa task
   */
  async deleteTask(id: string): Promise<void> {
    const task = await this.taskRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`TelesalesTask with id ${id} not found`);
    }
    await this.taskRepository.delete(id);
  }

  async resolveDefaultStatusId(): Promise<string | null> {
    const preferred = await this.statusRepository.findOne({
      where: { code: "new_data", isActive: true },
    });
    if (preferred) {
      return preferred.id;
    }

    const firstActive = await this.statusRepository
      .createQueryBuilder("status")
      .where("status.isActive = :isActive", { isActive: true })
      .orderBy("status.createdAt", "ASC")
      .getOne();

    return firstActive?.id ?? null;
  }

  async isExistingCustomer(phoneNumbers: string[]): Promise<boolean> {
    if (!phoneNumbers || phoneNumbers.length === 0) {
      return false;
    }

    const sanitized = phoneNumbers
      .map((phone) => phone?.trim())
      .filter((phone): phone is string => !!phone);

    if (sanitized.length === 0) {
      return false;
    }

    const result = await this.customerRepository
      .createQueryBuilder("customer")
      .where(
        `EXISTS (
          SELECT 1
          FROM jsonb_array_elements(COALESCE(customer.phones::jsonb, '[]'::jsonb)) AS phone
          WHERE phone->>'internationalNumber' = ANY (:phones)
             OR phone->>'formattedNumber' = ANY (:phones)
        )`,
        { phones: sanitized },
      )
      .limit(1)
      .getOne();

    return !!result;
  }

  /**
   * Tìm task theo conversationId hoặc psid từ metadata
   */
  async findTaskByConversationIdOrPsid(
    conversationId?: string,
    psid?: string,
  ): Promise<TelesalesTaskEntity | null> {
    return this.taskRepository.findByConversationIdOrPsid(conversationId, psid);
  }

  /**
   * Lấy settings cho user hiện tại
   * Bao gồm: groups, flows, users trong groups (nếu user là lead), và activity mapping
   */
  async getUserSettings(
    userId: string,
  ): Promise<TelesalesUserSettingsResponseDto> {
    const cacheKey = `telesales:user-settings:${userId}`;

    return this.cacheService.getOrSet(
      cacheKey,
      async () => {
        // 1. Lấy tất cả groups mà user thuộc về
        const userMemberships = await this.groupMemberRepository.find({
          where: { userId },
          relations: ["group"],
        });

        // 8. Lấy tất cả statuses (chỉ active) - lấy trước để có thể return ngay nếu không có memberships
        const allStatusesForEarlyReturn = await this.statusRepository.find({
          where: { isActive: true },
          order: { createdAt: "ASC" },
        });

        const statusesDtoForEarlyReturn = allStatusesForEarlyReturn.map((status) => ({
          id: status.id,
          code: status.code,
          label: status.label,
          description: status.description,
          isActive: status.isActive,
          metadata: status.metadata,
        }));

        if (userMemberships.length === 0) {
          return {
            groups: [],
            flows: [],
            activitiesByStatus: {},
            statuses: statusesDtoForEarlyReturn,
          };
        }

        const userGroupIds = userMemberships.map((m) => m.groupId);
        const userGroups = userMemberships
          .map((m) => m.group)
          .filter((g): g is UserGroupEntity => Boolean(g));

        // 2. Lấy các groups mà user là lead để lấy users trong group đó
        const leadMemberships = userMemberships.filter(
          (m) => m.role === UserGroupRole.LEAD,
        );
        const leadGroupIds = leadMemberships.map((m) => m.groupId);

        // 3. Lấy users trong các lead groups
        const leadGroupMembers =
          leadGroupIds.length > 0
            ? await this.groupMemberRepository.find({
              where: { groupId: In(leadGroupIds) },
              relations: ["user"],
            })
            : [];

        // Group users by groupId
        const usersByGroupId = new Map<string, any[]>();
        leadGroupMembers.forEach((member) => {
          if (!usersByGroupId.has(member.groupId)) {
            usersByGroupId.set(member.groupId, []);
          }
          if (member.user) {
            usersByGroupId.get(member.groupId)!.push({
              userId: member.userId,
              fullName: member.user.fullName,
              username: member.user.username,
            });
          }
        });

        // 4. Build groups DTO
        const groupsDto: TelesalesUserSettingsResponseDto["groups"] =
          userGroups.map((group) => ({
            groupId: group.id,
            groupName: group.name,
            groupType: group.type,
            users: leadGroupIds.includes(group.id)
              ? usersByGroupId.get(group.id) || []
              : [],
          }));

        // 5. Lấy các flows mà user thuộc về (qua groups)
        const flowGroups = await this.flowGroupRepository.find({
          where: { groupId: In(userGroupIds) },
          relations: ["flow", "group"],
        });

        // Group flows by flowId
        const flowsMap = new Map<
          string,
          {
            flow: TelesalesFlowAssignmentEntity;
            groups: UserGroupEntity[];
          }
        >();

        flowGroups.forEach((fg) => {
          if (!fg.flow || !fg.group) return;

          if (!flowsMap.has(fg.flowId)) {
            flowsMap.set(fg.flowId, {
              flow: fg.flow,
              groups: [],
            });
          }

          const entry = flowsMap.get(fg.flowId)!;
          if (!entry.groups.find((g) => g.id === fg.groupId)) {
            entry.groups.push(fg.group);
          }
        });

        // 6. Build flows DTO với groups và users
        const flowsDto: TelesalesUserSettingsResponseDto["flows"] = Array.from(
          flowsMap.values(),
        ).map(({ flow, groups }) => {
          const groupsWithUsers = groups.map((group) => {
            const isLeadGroup = leadGroupIds.includes(group.id);
            return {
              groupId: group.id,
              groupName: group.name,
              groupType: group.type,
              users: isLeadGroup
                ? usersByGroupId.get(group.id) || []
                : [],
            };
          });

          return {
            flowId: flow.id,
            flowName: flow.name,
            groups: groupsWithUsers,
          };
        });

        // 7. Lấy tất cả activities và map theo fromStatusId (chỉ lấy active và có đầy đủ toStatus, action)
        const allActivities = await this.activityEntityRepository.find({
          where: { isActive: true },
          relations: ["toStatus", "action"],
        });

        const activitiesByStatus: Record<string, TelesalesUserSettingsResponseDto["activitiesByStatus"][string]> = {};

        allActivities.forEach((activity) => {
          // Chỉ lấy activities có đầy đủ toStatus và action
          if (!activity.toStatus || !activity.action) {
            return;
          }

          const statusKey = activity.fromStatusId ?? "null";
          if (!activitiesByStatus[statusKey]) {
            activitiesByStatus[statusKey] = [];
          }

          activitiesByStatus[statusKey].push({
            id: activity.id,
            actionId: activity.actionId,
            toStatusId: activity.toStatusId,
            action: {
              id: activity.action.id,
              label: activity.action.label,
            },
            toStatus: {
              id: activity.toStatus.id,
              label: activity.toStatus.label,
            },
            metadata: activity.metadata,
          });
        });

        // 8. Lấy tất cả statuses (chỉ active)
        const allStatuses = await this.statusRepository.find({
          where: { isActive: true },
          order: { createdAt: "ASC" },
        });

        const statusesDto = allStatuses.map((status) => ({
          id: status.id,
          code: status.code,
          label: status.label,
          description: status.description,
          isActive: status.isActive,
          metadata: status.metadata,
        }));

        return {
          groups: groupsDto,
          flows: flowsDto,
          activitiesByStatus,
          statuses: statusesDto,
        };
      },
      {
        ttlSeconds: 5 * 60, // 5 phút
        tags: [this.settingsCacheTag, `telesales:user-settings:${userId}`],
      },
    );
  }

  /**
   * Lấy thống kê số lượng task theo status
   * Trả về tất cả status với count (kể cả count = 0)
   */
  async getTaskStatistics(
    userId: string,
  ): Promise<TaskStatisticsResponseDto> {
    // 1. Lấy tất cả memberships của user trong các groups
    const userMemberships = await this.groupMemberRepository.find({
      where: { userId },
    });

    // 2. Phân loại groups theo role của user
    const memberGroupIds: string[] = []; // Groups mà user chỉ là MEMBER
    const leaderGroupIds: string[] = []; // Groups mà user là LEADER hoặc MANAGER

    for (const membership of userMemberships) {
      if (membership.role === UserGroupRole.MEMBER) {
        memberGroupIds.push(membership.groupId);
      } else if (
        membership.role === UserGroupRole.LEAD ||
        membership.role === UserGroupRole.MANAGER
      ) {
        leaderGroupIds.push(membership.groupId);
      }
    }

    // 3. Lấy tất cả statuses (chỉ active)
    const allStatuses = await this.statusRepository.find({
      where: { isActive: true },
      order: { createdAt: "ASC" },
    });

    // 4. Count tasks theo từng status
    const statistics: TaskStatisticsByStatus[] = [];

    // Nếu user không thuộc group nào, fallback về logic cũ: chỉ đếm task của chính user
    const hasGroupMemberships =
      memberGroupIds.length > 0 || leaderGroupIds.length > 0;

    for (const status of allStatuses) {
      const counts = await this.taskRepository.countByStatus(
        status.id,
        // Không truyền assignedUserId khi có group filtering (group logic sẽ xử lý)
        undefined,
        // Group-based filtering
        memberGroupIds.length > 0 ? memberGroupIds : undefined,
        leaderGroupIds.length > 0 ? leaderGroupIds : undefined,
        hasGroupMemberships ? userId : undefined,
      );

      statistics.push({
        statusId: status.id,
        statusLabel: status.label,
        totalCount: counts.total,
        pendingInteractionCount: counts.pendingInteraction,
      });
    }

    return {
      statistics,
    };
  }
}

