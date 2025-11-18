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

@Injectable()
export class TelesalesService {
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
  ) {}

  /**
   * Search tasks với các filter
   */
  async searchTasks(
    dto: SearchTelesalesTaskDto,
  ): Promise<PaginatedResult<TelesalesTaskEntity>> {
    const result = await this.taskRepository.findAll({
      phone: dto.phone,
      customerName: dto.customerName,
      status: dto.status,
      statusId: dto.statusId,
      assignedUserId: dto.assignedUserId,
      adsUserId: dto.adsUserId,
      sourceType: dto.sourceType,
      search: dto.search,
      page: dto.page,
      limit: dto.limit,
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
    userId: string,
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

    const updatedTask = await this.taskRepository.update(id, {
      statusId: activity.toStatusId,
      actionId: activity.actionId,
      isPendingInteraction: false,
      isComplete: Boolean(targetStatus.metadata?.isComplete),
      updatedBy: userId,
    });

    await this.logRepository.create({
      taskId: id,
      activityType: TelesalesActivityType.STATUS_TRANSITION,
      userId,
      fromStatusId: currentStatusId || undefined,
      toStatusId: activity.toStatusId,
      description:
        dto.description ||
        `Thực hiện hành động ${
          activity.action?.name || "không xác định"
        } để chuyển trạng thái`,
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
}
