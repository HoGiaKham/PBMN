import { Injectable, NotFoundException, Inject } from "@nestjs/common";
import { ITelesalesTaskActivityRepository } from "../../domain/repositories/telesales-task-activity.repository.interface";
import {
  TelesalesTaskActionRepositoryToken,
  TelesalesTaskActivityRepositoryToken,
  TelesalesTaskStatusRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { TelesalesTaskActivityEntity } from "../../domain/entities/telesales-task-activity.entity";
import { ITelesalesTaskStatusRepository } from "../../domain/repositories/telesales-task-status.repository.interface";
import { ITelesalesTaskActionRepository } from "../../domain/repositories/telesales-task-action.repository.interface";
import {
  TelesalesTaskActivityMetadata,
} from "../../domain/entities/telesales-task-activity.entity";

@Injectable()
export class UpdateTelesalesTaskActivityUseCase {
  constructor(
    @Inject(TelesalesTaskActivityRepositoryToken)
    private readonly activityRepository: ITelesalesTaskActivityRepository,
    @Inject(TelesalesTaskStatusRepositoryToken)
    private readonly statusRepository: ITelesalesTaskStatusRepository,
    @Inject(TelesalesTaskActionRepositoryToken)
    private readonly actionRepository: ITelesalesTaskActionRepository,
  ) {}

  /**
   * Execute use case: Cập nhật nhiều activities cùng lúc
   */
  async execute(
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

    return updatedActivities;
  }

  private normalizeMetadata(
    metadata?: Record<string, any>,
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
        }))
        .filter((action) => action.targetStatusId);

      if (sanitized.length > 0) {
        next.scheduledActions = sanitized;
      }
    }

    return Object.keys(next).length > 0 ? next : null;
  }
}
