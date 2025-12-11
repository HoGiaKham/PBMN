import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  TelesalesTaskActionRepositoryToken,
  TelesalesTaskActivityRepositoryToken,
  TelesalesTaskStatusRepositoryToken,
} from "src/shared/tokens/di.tokens";
import {
  TelesalesTaskActivityEntity,
  TelesalesTaskActivityMetadata,
} from "../../domain/entities/telesales-task-activity.entity";
import { ITelesalesTaskActionRepository } from "../../domain/repositories/telesales-task-action.repository.interface";
import { ITelesalesTaskActivityRepository } from "../../domain/repositories/telesales-task-activity.repository.interface";
import { ITelesalesTaskStatusRepository } from "../../domain/repositories/telesales-task-status.repository.interface";
import { CreateTelesalesTaskActivityDto } from "../dto/create-telesales-task-activity.dto";

@Injectable()
export class CreateTelesalesTaskActivityUseCase {
  constructor(
    @Inject(TelesalesTaskActivityRepositoryToken)
    private readonly activityRepository: ITelesalesTaskActivityRepository,
    @Inject(TelesalesTaskStatusRepositoryToken)
    private readonly statusRepository: ITelesalesTaskStatusRepository,
    @Inject(TelesalesTaskActionRepositoryToken)
    private readonly actionRepository: ITelesalesTaskActionRepository,
  ) {}

  /**
   * Execute use case: Tạo activity mới
   */
  async execute(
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
      throw new NotFoundException(`Action with id ${dto.actionId} not found`);
    }

    const created = await this.activityRepository.create({
      ...dto,
      actionId: dto.actionId,
      fromStatusId: dto.fromStatusId ?? null,
      isActive: dto.isActive ?? true,
      metadata: this.normalizeMetadata(dto.metadata),
    });

    return created;
  }

  private normalizeMetadata(
    metadata?: CreateTelesalesTaskActivityDto["metadata"],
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
        .map((action) => {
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
