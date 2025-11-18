import { Injectable, NotFoundException, Inject, Logger } from "@nestjs/common";
import {
  TelesalesTaskActivityEntity,
  TelesalesTaskActivityMetadata,
} from "./entities/telesales-task-activity.entity";
import { ITelesalesTaskActivityRepository } from "./repositories/telesales-task-activity.repository.interface";
import {
  TelesalesActionRepositoryToken,
  TelesalesTaskActivityRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { CreateTelesalesTaskActivityDto } from "./dto/create-telesales-task-activity.dto";
import { UpdateTelesalesTaskActivityDto } from "./dto/update-telesales-task-activity.dto";
import { ITelesalesTaskStatusRepository } from "./repositories/telesales-task-status.repository.interface";
import { TelesalesTaskStatusRepositoryToken } from "src/shared/tokens/di.tokens";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { ITelesalesActionRepository } from "./repositories/telesales-action.repository.interface";

@Injectable()
export class TelesalesTaskActivityService {
  private readonly nextStatusCacheTag = "telesales-task-next-statuses";
  private readonly logger = new Logger(TelesalesTaskActivityService.name);

  constructor(
    @Inject(TelesalesTaskActivityRepositoryToken)
    private readonly activityRepository: ITelesalesTaskActivityRepository,
    @Inject(TelesalesTaskStatusRepositoryToken)
    private readonly statusRepository: ITelesalesTaskStatusRepository,
    @Inject(TelesalesActionRepositoryToken)
    private readonly actionRepository: ITelesalesActionRepository,
    private readonly cacheService: CacheService,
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
    fromStatusId: string | null,
  ): Promise<TelesalesTaskActivityEntity[]> {
    return this.activityRepository.findByFromStatusId(fromStatusId);
  }

  /**
   * Lấy danh sách trạng thái có thể chuyển đến từ trạng thái hiện tại (có cache)
   */
  async getNextStatuses(
    fromStatusId?: string | null,
  ): Promise<TelesalesTaskActivityEntity[]> {
    const normalized = fromStatusId ?? null;
    const cacheKey = `telesales:next-status:${normalized ?? "null"}`;

    return this.cacheService.getOrSet(
      cacheKey,
      () => this.activityRepository.findByFromStatusId(normalized),
      {
        ttlSeconds: 5 * 60, // 5 phút
        tags: [this.nextStatusCacheTag],
      },
    );
  }

  /**
   * Tạo activity mới
   */
  async create(
    dto: CreateTelesalesTaskActivityDto,
  ): Promise<TelesalesTaskActivityEntity> {
    // Kiểm tra fromStatus và toStatus có tồn tại không
    if (dto.fromStatusId) {
      const fromStatus = await this.statusRepository.findById(dto.fromStatusId);
      if (!fromStatus) {
        throw new NotFoundException(
          `Status with id ${dto.fromStatusId} not found`,
        );
      }
    }

    const toStatus = await this.statusRepository.findById(dto.toStatusId);
    if (!toStatus) {
      throw new NotFoundException(`Status with id ${dto.toStatusId} not found`);
    }

    const action = await this.actionRepository.findById(dto.actionId);
    if (!action) {
      throw new NotFoundException(
        `Action with id ${dto.actionId} not found`,
      );
    }

    const created = await this.activityRepository.create({
      ...dto,
      actionId: dto.actionId,
      fromStatusId: dto.fromStatusId ?? null,
      isActive: dto.isActive ?? true,
      metadata: this.normalizeMetadata(dto.metadata),
    });

    await this.invalidateNextStatusesCache();

    return created;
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
    if (dto.fromStatusId !== undefined) {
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
    }

    if (dto.toStatusId) {
      const toStatus = await this.statusRepository.findById(dto.toStatusId);
      if (!toStatus) {
        throw new NotFoundException(
          `Status with id ${dto.toStatusId} not found`,
        );
      }
    }

    if (dto.actionId) {
      const action = await this.actionRepository.findById(dto.actionId);
      if (!action) {
        throw new NotFoundException(
          `Action with id ${dto.actionId} not found`,
        );
      }
    }

    const updated = await this.activityRepository.update(id, {
      ...dto,
      metadata:
        dto.metadata !== undefined
          ? this.normalizeMetadata(dto.metadata)
          : undefined,
      fromStatusId:
        dto.fromStatusId !== undefined ? dto.fromStatusId ?? null : undefined,
    });

    await this.invalidateNextStatusesCache();

    return updated;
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
    await this.invalidateNextStatusesCache();
  }

  /**
   * Bulk update activities - cập nhật nhiều activities cùng lúc
   */
  async bulkUpdate(
    activities: Array<{
      id: string;
      fromStatusId?: string | null;
      toStatusId?: string;
      actionId?: string;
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
      if (activityData.fromStatusId !== undefined) {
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

      if (activityData.actionId) {
        const action = await this.actionRepository.findById(
          activityData.actionId,
        );
        if (!action) {
          throw new NotFoundException(
            `Action with id ${activityData.actionId} not found`,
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
      if (activityData.actionId !== undefined) {
        updateDto.actionId = activityData.actionId;
      }
      if (activityData.isActive !== undefined) {
        updateDto.isActive = activityData.isActive;
      }
      if (activityData.metadata !== undefined) {
        updateDto.metadata = this.normalizeMetadata(activityData.metadata);
      }

      const updated = await this.activityRepository.update(
        activityData.id,
        updateDto,
      );
      updatedActivities.push(updated);
    }

    await this.invalidateNextStatusesCache();

    return updatedActivities;
  }

  private normalizeMetadata(
    metadata?:
      | CreateTelesalesTaskActivityDto["metadata"]
      | UpdateTelesalesTaskActivityDto["metadata"],
  ): TelesalesTaskActivityMetadata | null {
    if (!metadata) {
      return null;
    }

    const next: TelesalesTaskActivityMetadata = {};

    if (metadata.allowedGroupTypes?.length) {
      next.allowedGroupTypes = metadata.allowedGroupTypes;
    }

    if (metadata.behavior?.type) {
      next.behavior = {
        type: metadata.behavior.type as "complete" | "scheduler",
        description: metadata.behavior.description,
      };
    }

    if (metadata.scheduledActions?.length) {
      const sanitized = metadata.scheduledActions
        .filter((action) => Boolean(action.id))
        .map((action) => ({
          id: action.id as string,
          delayMs: action.delayMs ?? 0,
          targetStatusId: action.targetStatusId ?? "",
          conditions: action.conditions,
          isActive: action.isActive,
          description: action.description,
        }))
        .filter((action) => action.targetStatusId);

      if (sanitized.length > 0) {
        next.scheduledActions = sanitized;
      }
    }

    return Object.keys(next).length > 0 ? next : null;
  }

  private async invalidateNextStatusesCache() {
    try {
      await this.cacheService.deleteKeysByTag(this.nextStatusCacheTag);
    } catch (error) {
      // Không throw lỗi vì đây chỉ là cache best-effort
      this.logger.warn(
        `Failed to invalidate next-status cache: ${String(error)}`,
      );
    }
  }
}
