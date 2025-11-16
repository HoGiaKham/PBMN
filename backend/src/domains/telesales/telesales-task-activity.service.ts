import {
  Injectable,
  NotFoundException,
  Inject,
  ConflictException,
} from "@nestjs/common";
import { TelesalesTaskActivityEntity } from "./entities/telesales-task-activity.entity";
import { ITelesalesTaskActivityRepository } from "./repositories/telesales-task-activity.repository.interface";
import { TelesalesTaskActivityRepositoryToken } from "src/shared/tokens/di.tokens";
import { CreateTelesalesTaskActivityDto } from "./dto/create-telesales-task-activity.dto";
import { UpdateTelesalesTaskActivityDto } from "./dto/update-telesales-task-activity.dto";
import { ITelesalesTaskStatusRepository } from "./repositories/telesales-task-status.repository.interface";
import { TelesalesTaskStatusRepositoryToken } from "src/shared/tokens/di.tokens";

@Injectable()
export class TelesalesTaskActivityService {
  constructor(
    @Inject(TelesalesTaskActivityRepositoryToken)
    private readonly activityRepository: ITelesalesTaskActivityRepository,
    @Inject(TelesalesTaskStatusRepositoryToken)
    private readonly statusRepository: ITelesalesTaskStatusRepository,
  ) {}

  /**
   * Lấy tất cả activities
   */
  async findAll(): Promise<TelesalesTaskActivityEntity[]> {
    return this.activityRepository.findAll();
  }

  /**
   * Lấy activity theo ID
   */
  async findById(id: string): Promise<TelesalesTaskActivityEntity> {
    const activity = await this.activityRepository.findById(id);
    if (!activity) {
      throw new NotFoundException(
        `TelesalesTaskActivity with id ${id} not found`,
      );
    }
    return activity;
  }

  /**
   * Lấy activities theo fromStatusId
   */
  async findByFromStatusId(
    fromStatusId: string,
  ): Promise<TelesalesTaskActivityEntity[]> {
    return this.activityRepository.findByFromStatusId(fromStatusId);
  }

  /**
   * Tạo activity mới
   */
  async create(
    dto: CreateTelesalesTaskActivityDto,
  ): Promise<TelesalesTaskActivityEntity> {
    // Kiểm tra fromStatus và toStatus có tồn tại không
    const fromStatus = await this.statusRepository.findById(dto.fromStatusId);
    if (!fromStatus) {
      throw new NotFoundException(
        `Status with id ${dto.fromStatusId} not found`,
      );
    }

    const toStatus = await this.statusRepository.findById(dto.toStatusId);
    if (!toStatus) {
      throw new NotFoundException(
        `Status with id ${dto.toStatusId} not found`,
      );
    }

    // Kiểm tra cặp fromStatusId - toStatusId đã tồn tại chưa (unique constraint)
    const allActivities = await this.activityRepository.findAll();
    const existing = allActivities.find(
      (a) =>
        a.fromStatusId === dto.fromStatusId &&
        a.toStatusId === dto.toStatusId,
    );
    if (existing) {
      throw new ConflictException(
        `Activity from status ${dto.fromStatusId} to status ${dto.toStatusId} already exists`,
      );
    }

    try {
      return await this.activityRepository.create({
        ...dto,
        orderIndex: dto.orderIndex ?? 0,
        isActive: dto.isActive ?? true,
      });
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      throw new Error(`Failed to create activity: ${error.message}`);
    }
  }

  /**
   * Cập nhật activity
   */
  async update(
    id: string,
    dto: UpdateTelesalesTaskActivityDto,
  ): Promise<TelesalesTaskActivityEntity> {
    const activity = await this.activityRepository.findById(id);
    if (!activity) {
      throw new NotFoundException(
        `TelesalesTaskActivity with id ${id} not found`,
      );
    }

    // Nếu update fromStatusId hoặc toStatusId, kiểm tra status có tồn tại không
    if (dto.fromStatusId) {
      const fromStatus = await this.statusRepository.findById(
        dto.fromStatusId,
      );
      if (!fromStatus) {
        throw new NotFoundException(
          `Status with id ${dto.fromStatusId} not found`,
        );
      }
    }

    if (dto.toStatusId) {
      const toStatus = await this.statusRepository.findById(dto.toStatusId);
      if (!toStatus) {
        throw new NotFoundException(
          `Status with id ${dto.toStatusId} not found`,
        );
      }
    }

    // Nếu update fromStatusId hoặc toStatusId, kiểm tra cặp mới có trùng với activity khác không
    if (dto.fromStatusId || dto.toStatusId) {
      const newFromStatusId = dto.fromStatusId || activity.fromStatusId;
      const newToStatusId = dto.toStatusId || activity.toStatusId;

      const allActivities = await this.activityRepository.findAll();
      const existing = allActivities.find(
        (a) =>
          a.id !== id &&
          a.fromStatusId === newFromStatusId &&
          a.toStatusId === newToStatusId,
      );
      if (existing) {
        throw new ConflictException(
          `Activity from status ${newFromStatusId} to status ${newToStatusId} already exists`,
        );
      }
    }

    try {
      return await this.activityRepository.update(id, dto);
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      throw new Error(`Failed to update activity: ${error.message}`);
    }
  }

  /**
   * Xóa activity
   */
  async delete(id: string): Promise<void> {
    const activity = await this.activityRepository.findById(id);
    if (!activity) {
      throw new NotFoundException(
        `TelesalesTaskActivity with id ${id} not found`,
      );
    }

    await this.activityRepository.delete(id);
  }

  /**
   * Bulk update activities - cập nhật nhiều activities cùng lúc
   */
  async bulkUpdate(
    activities: Array<{
      id: string;
      fromStatusId?: string;
      toStatusId?: string;
      label?: string;
      action?: string;
      orderIndex?: number;
      isActive?: boolean;
      metadata?: Record<string, any>;
    }>,
  ): Promise<TelesalesTaskActivityEntity[]> {
    const updatedActivities: TelesalesTaskActivityEntity[] = [];

    for (const activityData of activities) {
      const activity = await this.activityRepository.findById(activityData.id);
      if (!activity) {
        throw new NotFoundException(
          `TelesalesTaskActivity with id ${activityData.id} not found`,
        );
      }

      // Kiểm tra fromStatus và toStatus nếu có thay đổi
      if (activityData.fromStatusId) {
        const fromStatus = await this.statusRepository.findById(
          activityData.fromStatusId,
        );
        if (!fromStatus) {
          throw new NotFoundException(
            `Status with id ${activityData.fromStatusId} not found`,
          );
        }
      }

      if (activityData.toStatusId) {
        const toStatus = await this.statusRepository.findById(
          activityData.toStatusId,
        );
        if (!toStatus) {
          throw new NotFoundException(
            `Status with id ${activityData.toStatusId} not found`,
          );
        }
      }

      // Kiểm tra unique constraint nếu có thay đổi fromStatusId hoặc toStatusId
      if (activityData.fromStatusId || activityData.toStatusId) {
        const newFromStatusId =
          activityData.fromStatusId || activity.fromStatusId;
        const newToStatusId = activityData.toStatusId || activity.toStatusId;

        const allActivities = await this.activityRepository.findAll();
        const existing = allActivities.find(
          (a) =>
            a.id !== activityData.id &&
            a.fromStatusId === newFromStatusId &&
            a.toStatusId === newToStatusId,
        );
        if (existing) {
          throw new ConflictException(
            `Activity from status ${newFromStatusId} to status ${newToStatusId} already exists`,
          );
        }
      }

      const updateDto: any = {};
      if (activityData.fromStatusId !== undefined) {
        updateDto.fromStatusId = activityData.fromStatusId;
      }
      if (activityData.toStatusId !== undefined) {
        updateDto.toStatusId = activityData.toStatusId;
      }
      if (activityData.label !== undefined) {
        updateDto.label = activityData.label;
      }
      if (activityData.action !== undefined) {
        updateDto.action = activityData.action;
      }
      if (activityData.orderIndex !== undefined) {
        updateDto.orderIndex = activityData.orderIndex;
      }
      if (activityData.isActive !== undefined) {
        updateDto.isActive = activityData.isActive;
      }
      if (activityData.metadata !== undefined) {
        updateDto.metadata = activityData.metadata;
      }

      const updated = await this.activityRepository.update(
        activityData.id,
        updateDto,
      );
      updatedActivities.push(updated);
    }

    return updatedActivities;
  }
}

