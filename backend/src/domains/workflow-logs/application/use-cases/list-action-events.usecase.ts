import { InjectRepository } from "@nestjs/typeorm";
import { Injectable } from "@nestjs/common";
import { Repository } from "typeorm";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { ActionEventsFilterDto } from "../dto/action-events-filter.dto";
import { WorkflowActionEvent } from "../../domain/entities/workflow-action-event.entity";

/**
 * Use case: Lấy danh sách action events với phân trang
 */
@Injectable()
export class ListActionEventsUseCase {
  constructor(
    @InjectRepository(WorkflowActionEvent)
    private readonly actionRepo: Repository<WorkflowActionEvent>,
  ) {}

  async execute(
    q: ActionEventsFilterDto,
  ): Promise<PaginatedResult<WorkflowActionEvent>> {
    const { page, limit, accountRunId, action, result, adId } = q;
    const skip = (page - 1) * limit;

    const base = this.actionRepo.createQueryBuilder("e");
    if (accountRunId)
      base.andWhere("e.workflow_account_run_id = :ar", { ar: accountRunId });
    if (action) base.andWhere("e.action = :a", { a: action });
    if (result) base.andWhere("e.result = :r", { r: result });
    if (adId) base.andWhere("e.ad_id = :ad", { ad: adId });

    const total = await base.getCount();
    const data = await base
      .orderBy("e.action_at", "DESC")
      .skip(skip)
      .take(limit)
      .getMany();

    return new PaginatedResult(data, total, page, limit);
  }
}
