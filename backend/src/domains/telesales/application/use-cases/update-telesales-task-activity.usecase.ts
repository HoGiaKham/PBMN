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
import { TelesalesTaskActivityMetadata } from "../../domain/entities/telesales-task-activity.entity";
import { UpdateTelesalesTaskActivityDto } from "../dto/update-telesales-task-activity.dto";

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
   * Execute use case: Cập nhật một activity
   */
  async execute(
    id: string,
    data: UpdateTelesalesTaskActivityDto,
  ): Promise<TelesalesTaskActivityEntity> {
    console.log(JSON.stringify(data, null, 2));

    const activity = await this.activityRepository.findById(id);
    if (!activity) {
      throw new NotFoundException(
        `TelesalesTaskActivity with id ${id} not found`,
      );
    }

    if (data.fromStatusId !== undefined && data.fromStatusId) {
      const fromStatus = await this.statusRepository.findById(
        data.fromStatusId,
      );

      if (!fromStatus) {
        throw new NotFoundException(
          `Status with id ${data.fromStatusId} not found`,
        );
      }
    }

    if (data.toStatusId) {
      const toStatus = await this.statusRepository.findById(data.toStatusId);
      if (!toStatus) {
        throw new NotFoundException(
          `Status with id ${data.toStatusId} not found`,
        );
      }
    }

    if (data.actionId) {
      const action = await this.actionRepository.findById(data.actionId);
      if (!action) {
        throw new NotFoundException(
          `Action with id ${data.actionId} not found`,
        );
      }
    }

    const updateDto: Record<string, any> = {};
    if (data.fromStatusId !== undefined) {
      updateDto.fromStatusId = data.fromStatusId;
    }
    if (data.toStatusId !== undefined) {
      updateDto.toStatusId = data.toStatusId;
    }
    if (data.actionId !== undefined) {
      updateDto.actionId = data.actionId;
    }
    if (data.isActive !== undefined) {
      updateDto.isActive = data.isActive;
    }
    if (data.metadata !== undefined) {
      console.log(data.metadata?.scheduledActions);
      console.log(this.normalizeMetadata(data.metadata));
      updateDto.metadata = this.normalizeMetadata(data.metadata);
    }

    return this.activityRepository.update(id, updateDto);
  }

  private normalizeMetadata(
    metadata?: Record<string, any> | null,
  ): TelesalesTaskActivityMetadata | null {
    if (!metadata) {
      return null;
    }

    const next: TelesalesTaskActivityMetadata = {};

    if (metadata.allowedGroupTypes?.length) {
      next.allowedGroupTypes = metadata.allowedGroupTypes;
    }

    if (typeof metadata.isCompleteAction === "boolean") {
      next.isCompleteAction = metadata.isCompleteAction;
    }

    if (metadata.scheduledActions?.length) {
      const sanitized = metadata.scheduledActions
        .filter(
          (action) => Boolean(action.id) && Boolean(action.targetStatusId),
        )
        .map((action: any) => {
          if (action.type === "time") {
            return {
              type: "time" as const,
              id: action.id,
              delayMs: action.delayMs ?? 0,
              targetStatusId: action.targetStatusId ?? "",
              conditions: action.conditions,
              isActive: action.isActive,
            };
          } else if (action.type === "order_status") {
            return {
              type: "order_status" as const,
              id: action.id,
              targetStatusId: action.targetStatusId ?? "",
              orderStatuses: action.orderStatuses?.filter(Boolean) ?? [],
              isActive: action.isActive,
            };
          }
          return null;
        })
        .filter((action): action is NonNullable<typeof action> => {
          if (!action) return false;
          if (action.type === "time") {
            return Boolean(action.delayMs && action.targetStatusId);
          } else if (action.type === "order_status") {
            return Boolean(
              action.targetStatusId && action.orderStatuses?.length > 0,
            );
          }
          return false;
        });

      if (sanitized.length > 0) {
        next.scheduledActions = sanitized;
      }
    }

    return Object.keys(next).length > 0 ? next : null;
  }
}
