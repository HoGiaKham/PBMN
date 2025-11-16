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
    // Nếu không có statusId, tìm status mặc định (code = "new_data")
    // Nếu không tìm thấy status mặc định, cho phép tạo task với statusId = null
    let statusId = dto.statusId;
    if (!statusId) {
      const defaultStatus = await this.statusRepository.findOne({
        where: { code: "new_data", isActive: true },
      });
      // Không throw error nếu không tìm thấy, cho phép statusId = null
      statusId = defaultStatus?.id || undefined;
    }

    const task = await this.taskRepository.create({
      ...dto,
      statusId,
      notes: [],
      // Nếu không có phones, khởi tạo với phone hiện tại
      phones: dto.phones || (dto.phone ? [dto.phone] : []),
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

    // Kiểm tra xem có thể chuyển từ trạng thái hiện tại sang trạng thái mới không
    // Nếu task chưa có statusId, cho phép chuyển sang bất kỳ status nào
    if (task.statusId) {
      const allowedActivities =
        await this.activityRepository.findByFromStatusId(task.statusId);
      const isAllowed = allowedActivities.some(
        (activity) => activity.toStatusId === dto.toStatusId,
      );

      if (!isAllowed) {
        const statusLabel = task.status?.label || "chưa có trạng thái";
        throw new BadRequestException(
          `Không thể chuyển từ trạng thái ${statusLabel} sang trạng thái mới`,
        );
      }
    }

    const oldStatusId = task.statusId;
    const updatedTask = await this.taskRepository.update(id, {
      statusId: dto.toStatusId,
      updatedBy: userId,
    });

    // Ghi log chuyển trạng thái
    const statusLabel = task.status?.label || "chưa có trạng thái";
    await this.logRepository.create({
      taskId: id,
      activityType: TelesalesActivityType.STATUS_TRANSITION,
      userId,
      fromStatusId: oldStatusId || undefined,
      toStatusId: dto.toStatusId,
      description:
        dto.description || `Chuyển từ ${statusLabel} sang trạng thái mới`,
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

    return this.activityRepository.findByFromStatusId(task.statusId);
  }

  /**
   * Lấy danh sách status có thể chuyển đến từ status hiện tại
   */
  async getAvailableStatuses(
    statusId: string,
  ): Promise<TelesalesTaskActivityEntity[]> {
    // Kiểm tra status có tồn tại không
    const status = await this.statusRepository.findOne({
      where: { id: statusId, isActive: true },
    });
    if (!status) {
      throw new NotFoundException(`Status with id ${statusId} not found`);
    }

    return this.activityRepository.findByFromStatusId(statusId);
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

  /**
   * Tìm initial status từ activity có isInitial = true
   */
  async getInitialStatus(): Promise<TelesalesTaskStatusEntity | null> {
    const initialActivity = await this.activityRepository.findInitialActivity();
    if (!initialActivity) {
      return null;
    }
    return initialActivity.toStatus;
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
