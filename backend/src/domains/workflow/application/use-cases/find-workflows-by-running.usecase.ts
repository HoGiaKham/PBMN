import { InjectRepository } from "@nestjs/typeorm";
import { Injectable } from "@nestjs/common";
import { In, Repository } from "typeorm";
import { Workflow } from "../../domain/entities/workflow.entity";
import { ScheduleType } from "../../types/enums/schedule.type";

export interface FindWorkflowsByRunningParams {
  trigger: "default" | "auto" | "scheduler";
  ids?: Array<string | number>;
  scheduleType?: ScheduleType;
  time?: string;
}

/**
 * Use case: Tìm workflows đang chạy với các điều kiện
 */
@Injectable()
export class FindWorkflowsByRunningUseCase {
  constructor(
    @InjectRepository(Workflow)
    private readonly workflowRepo: Repository<Workflow>,
  ) {}

  async execute(params: FindWorkflowsByRunningParams): Promise<Workflow[]> {
    const { trigger, ids, scheduleType, time } = params;

    const where: any = { isRunning: true };

    switch (trigger) {
      case "default":
        if (ids && ids.length > 0) {
          const normalizedIds = ids
            .map((value) =>
              typeof value === "string" ? value.trim() : String(value),
            )
            .filter((value) => value.length > 0);
          if (normalizedIds.length > 0) {
            where.id = In(normalizedIds);
          }
        }
        break;

      case "auto":
        where.scheduleType = ScheduleType.RUN_IMMEDIATELY;
        break;

      case "scheduler":
        if (!scheduleType || !time) {
          throw new Error(
            "scheduleType và time là bắt buộc khi trigger = scheduler",
          );
        }
        where.scheduleType = scheduleType;
        where.time = time;
        break;
    }

    return this.workflowRepo.find({ where });
  }
}
