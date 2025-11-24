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
  PhoneNumberVariants,
  ensurePhoneNumberVariants,
} from "src/common/helper/handle-phone-number.helper";
import { CustomerEntity } from "../customers/entities/customer.entity";
import { TelesalesFlowAssignmentEntity } from "../telesale-flow/entities/telesales-flow-assignment.entity";
import { TelesalesFlowAssignmentGroupEntity } from "../telesale-flow/entities/telesales-flow-assignment-group.entity";
import { TelesalesFlowAssignmentProductEntity } from "../telesale-flow/entities/telesales-flow-assignment-product.entity";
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
    @InjectRepository(TelesalesFlowAssignmentProductEntity)
    private readonly flowProductRepository: Repository<TelesalesFlowAssignmentProductEntity>,
    @InjectRepository(UserGroupEntity)
    private readonly groupRepository: Repository<UserGroupEntity>,
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
    @InjectRepository(TelesalesTaskActivityEntity)
    private readonly activityEntityRepository: Repository<TelesalesTaskActivityEntity>,
    @InjectRepository(TelesalesTaskActionEntity)
    private readonly actionRepository: Repository<TelesalesTaskActionEntity>,
    @InjectRepository(TelesalesTaskEntity)
    private readonly taskEntityRepository: Repository<TelesalesTaskEntity>,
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
    // Nếu có groupId trong filter, filter trực tiếp theo groupId và assignedUserId
    if (dto.groupId) {
      const result = await this.taskRepository.findAll({
        phone: dto.phone,
        customerName: dto.customerName,
        status: dto.status,
        statusId: dto.statusId,
        statusIds: dto.statusIds,
        assignedUserId: dto.assignedUserId, // Filter theo assignedUserId nếu có
        adsUserId: dto.adsUserId,
        sourceType: dto.sourceType,
        search: dto.search,
        page: dto.page,
        limit: dto.limit,
        // Filter theo groupId cụ thể (groupUserId trong entity)
        filterGroupId: dto.groupId,
        // Filter theo flowId
        flowId: dto.flowId,
        // Filter theo thời gian tạo task
        fromDate: dto.fromDate,
        toDate: dto.toDate,
        // Filter theo có đơn hàng hay không
        hasOrder: dto.hasOrder,
      });

      return {
        data: result.data,
        total: result.total,
        page: result.page,
        limit: result.limit,
      };
    }

    // Logic cũ: Lấy tất cả memberships của user trong các groups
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
      // Nếu có assignedUserId trong filter, ưu tiên filter theo assignedUserId
      assignedUserId: dto.assignedUserId || (hasGroupMemberships ? undefined : undefined),
      adsUserId: dto.adsUserId,
      sourceType: dto.sourceType,
      search: dto.search,
      page: dto.page,
      limit: dto.limit,
      // Group-based filtering
      memberGroupIds: memberGroupIds.length > 0 ? memberGroupIds : undefined,
      leaderGroupIds: leaderGroupIds.length > 0 ? leaderGroupIds : undefined,
      userId: hasGroupMemberships ? userId : undefined,
      // Filter theo flowId
      flowId: dto.flowId,
      // Filter theo thời gian tạo task
      fromDate: dto.fromDate,
      toDate: dto.toDate,
      // Filter theo có đơn hàng hay không
      hasOrder: dto.hasOrder,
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

    // PhoneNumberVariants đã là array format
    let phonesArray: PhoneNumberVariants = [];

    if (dto.phones) {
      phonesArray = ensurePhoneNumberVariants(dto.phones);
    } else if (dto.phone) {
      // Tạo từ single phone
      phonesArray = buildPhoneVariantsFromList([dto.phone]);
    }

    // Xử lý notes nếu có note ban đầu
    const notes = dto.note
      ? [
        {
          content: dto.note,
          createdAt: new Date().toISOString(),
          createdBy: userId,
        },
      ]
      : [];

    // Loại bỏ field 'note' khỏi dto vì nó không phải field của entity
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { note: _note, ...taskData } = dto;

    const task = await this.taskRepository.create({
      ...taskData,
      statusId,
      isPendingInteraction: true,
      isComplete: false,
      notes,
      phones: phonesArray.length > 0 ? phonesArray : undefined,
      updatedBy: userId, // User tạo task
    });

    // Ghi log tạo task
    await this.logRepository.create({
      taskId: task.id,
      activityType: TelesalesActivityType.ASSIGNED,
      userId,
      description: `Task được tạo${dto.note ? ` với ghi chú: ${dto.note.substring(0, 100)}${dto.note.length > 100 ? "..." : ""}` : ""}`,
      toStatusId: statusId || undefined,
    });

    // Nếu có note, ghi log thêm note
    if (dto.note) {
      await this.logRepository.create({
        taskId: task.id,
        activityType: TelesalesActivityType.NOTE_ADDED,
        userId,
        description: `Thêm note: ${dto.note.substring(0, 100)}${dto.note.length > 100 ? "..." : ""}`,
      });
    }

    return task;
  }

  /**
   * Cập nhật task
   */
  async updateTask(
    id: string,
    dto: UpdateTelesalesTaskDto,
    userId?: string | null,
  ): Promise<TelesalesTaskEntity> {
    const task = await this.taskRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`TelesalesTask with id ${id} not found`);
    }

    // PhoneNumberVariants đã là array format
    const updateData = {
      ...dto,
      phones: dto.phones ? ensurePhoneNumberVariants(dto.phones) : undefined,
      updatedBy: userId || undefined,
    };

    const updatedTask = await this.taskRepository.update(id, updateData);

    // Ghi log cập nhật (chỉ khi có userId)
    if (userId) {
      await this.logRepository.create({
        taskId: id,
        activityType: TelesalesActivityType.UPDATED,
        userId,
        description: "Task được cập nhật",
        metadata: { changes: dto },
      });
    }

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
   * Tìm task theo conversationId, psid, hoặc phones từ metadata
   * Chỉ lấy task có is_complete = false
   */
  async findTaskByConversationIdOrPsidOrPhones(
    conversationId?: string,
    psid?: string,
    phones?: PhoneNumberVariants,
  ): Promise<TelesalesTaskEntity | null> {
    const phoneArray = phones?.map((p) => ({
      international: p.international,
      national: p.national,
      raw: p.raw,
    }));
    return this.taskRepository.findByConversationIdOrPsidOrPhones(
      conversationId,
      psid,
      phoneArray,
    );
  }

  /**
   * Tra cứu customer và tasks theo customerId, psid, conversationId, hoặc phone
   * Trả về customer (nếu có) và danh sách tasks liên quan
   */
  async lookupCustomerAndTasks(params: {
    customerId?: string;
    psid?: string;
    conversationId?: string;
    phone?: string;
  }): Promise<{
    customerById: CustomerEntity | null;
    customerBySearch: CustomerEntity | null;
    isSameCustomer: boolean;
    tasks: TelesalesTaskEntity[];
  }> {
    const { customerId, psid, conversationId, phone } = params;

    // 1. Tìm customer theo ID (nếu có)
    let customerById: CustomerEntity | null = null;
    if (customerId) {
      customerById = await this.customerRepository.findOne({
        where: { id: customerId },
      });
    }

    // 2. Tìm customer theo psid, conversationId, hoặc phone
    // Sử dụng customerRepository trực tiếp thay vì customersService để tránh circular dependency
    let customerBySearch: CustomerEntity | null = null;
    if (psid || conversationId || phone) {
      const phones = phone ? buildPhoneVariantsFromList([phone]) : [];
      const customerPhones = phones.map((p) => ({
        international: p.international,
        national: p.national,
      }));

      // Import ICustomerRepository để sử dụng method findByPhonesOrPsidOrConversationId
      // Tạm thời sử dụng query trực tiếp
      const queryBuilder = this.customerRepository.createQueryBuilder("customer");
      const conditions: string[] = [];
      const parameters: Record<string, any> = {};

      if (customerPhones.length > 0) {
        const phoneConditions: string[] = [];
        customerPhones.forEach((phone, index) => {
          const intKey = `phoneInt${index}`;
          const natKey = `phoneNat${index}`;
          parameters[intKey] = phone.international;
          parameters[natKey] = phone.national;
          phoneConditions.push(
            `(
              customer.phones::jsonb @> jsonb_build_array(jsonb_build_object('international', CAST(:${intKey} AS text))) OR
              customer.phones::jsonb @> jsonb_build_array(jsonb_build_object('national', CAST(:${natKey} AS text)))
            )`,
          );
        });
        if (phoneConditions.length > 0) {
          conditions.push(`(${phoneConditions.join(" OR ")})`);
        }
      }

      if (psid) {
        parameters.psid = psid;
        conditions.push(
          `customer.metadata->'sources' @> jsonb_build_array(jsonb_build_object('psid', CAST(:psid AS text)))`,
        );
      }

      if (conversationId) {
        parameters.conversationId = conversationId;
        conditions.push(
          `customer.metadata->'sources' @> jsonb_build_array(jsonb_build_object('conversationId', CAST(:conversationId AS text)))`,
        );
      }

      if (conditions.length > 0) {
        queryBuilder.where(`(${conditions.join(" OR ")})`, parameters);
        queryBuilder.limit(1);
        customerBySearch = await queryBuilder.getOne();
      }
    }

    // 3. Kiểm tra 2 customer có khớp không (cùng 1 row trong DB)
    const isSameCustomer = customerById && customerBySearch
      ? customerById.id === customerBySearch.id
      : false;

    // 4. Tìm tasks theo psid, conversationId, hoặc phones
    const phones = phone ? buildPhoneVariantsFromList([phone]) : [];
    const phoneArray = phones.map((p) => ({
      international: p.international,
      national: p.national,
      raw: p.raw,
    }));

    // Tìm tất cả tasks (không chỉ is_complete = false) bằng cách query trực tiếp
    // Sử dụng taskEntityRepository trực tiếp từ TypeORM
    const taskQueryBuilder = this.taskEntityRepository
      .createQueryBuilder("task")
      .leftJoinAndSelect("task.assignedUser", "assignedUser")
      .leftJoinAndSelect("task.status", "status")
      .leftJoinAndSelect("task.customer", "customer")
      .orderBy("task.createdAt", "DESC");

    const taskConditions: string[] = [];
    const taskParameters: Record<string, any> = {};

    if (conversationId) {
      taskConditions.push("task.metadata->>'conversationId' = :conversationId");
      taskParameters.conversationId = conversationId;
    }

    if (psid) {
      taskConditions.push("task.metadata->>'psid' = :psid");
      taskParameters.psid = psid;
    }

    if (phoneArray.length > 0) {
      const phoneTaskConditions: string[] = [];
      phoneArray.forEach((phone, index) => {
        const intKey = `taskPhoneInt${index}`;
        const natKey = `taskPhoneNat${index}`;
        taskParameters[intKey] = phone.international;
        taskParameters[natKey] = phone.national;
        phoneTaskConditions.push(
          `(
            task.phones::jsonb @> jsonb_build_array(jsonb_build_object('international', CAST(:${intKey} AS text))) OR
            task.phones::jsonb @> jsonb_build_array(jsonb_build_object('national', CAST(:${natKey} AS text)))
          )`,
        );
      });
      if (phoneTaskConditions.length > 0) {
        taskConditions.push(`(${phoneTaskConditions.join(" OR ")})`);
      }
    }

    let tasks: TelesalesTaskEntity[] = [];
    if (taskConditions.length > 0) {
      taskQueryBuilder.where(`(${taskConditions.join(" OR ")})`, taskParameters);
      tasks = await taskQueryBuilder.getMany();
    }

    return {
      customerById,
      customerBySearch,
      isSameCustomer,
      tasks,
    };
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

        // 6. Lấy products cho tất cả flows
        const flowIds = Array.from(flowsMap.keys());
        const flowProducts = flowIds.length > 0
          ? await this.flowProductRepository.find({
            where: { flowId: In(flowIds) },
            relations: ["product", "product.category"],
          })
          : [];

        // Group products by flowId
        const productsByFlowId = new Map<string, typeof flowProducts>();
        flowProducts.forEach((fp) => {
          if (!productsByFlowId.has(fp.flowId)) {
            productsByFlowId.set(fp.flowId, []);
          }
          productsByFlowId.get(fp.flowId)!.push(fp);
        });

        // 7. Build flows DTO với groups, users và products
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

          // Map products cho flow này
          const flowProductsList = productsByFlowId.get(flow.id) || [];
          const productsDto = flowProductsList.map((fp) => ({
            productId: fp.productId,
            productName: fp.product?.name || null,
            price: fp.product?.price || null,
            unit: fp.product?.unit || null,
            categoryName: fp.product?.category?.name || null,
          }));

          return {
            flowId: flow.id,
            flowName: flow.name,
            groups: groupsWithUsers,
            products: productsDto,
          };
        });

        // 8. Lấy tất cả activities và map theo fromStatusId (chỉ lấy active và có đầy đủ toStatus, action)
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

