import { InjectRepository } from "@nestjs/typeorm";
import { Injectable } from "@nestjs/common";
import { Repository, Equal } from "typeorm";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { AdEventsFilterDto } from "../dto/ad-events-filter.dto";
import { WorkflowAdEvent } from "../../domain/entities/workflow-ad-event.entity";

/**
 * Use case: Lấy danh sách ad events với phân trang
 */
@Injectable()
export class ListAdEventsUseCase {
  constructor(
    @InjectRepository(WorkflowAdEvent)
    private readonly adRepo: Repository<WorkflowAdEvent>,
  ) {}

  async execute(
    q: AdEventsFilterDto,
  ): Promise<PaginatedResult<WorkflowAdEvent>> {
    const { page, limit, accountRunId, eventType, result, adId } = q;
    const skip = (page - 1) * limit;

    const base = this.adRepo.createQueryBuilder("e");
    if (accountRunId)
      base.andWhere("e.workflow_account_run_id = :ar", { ar: accountRunId });
    if (eventType) base.andWhere("e.event_type = :t", { t: eventType });
    if (result) base.andWhere("e.result = :r", { r: result });
    if (adId) base.andWhere("e.ad_id = :ad", { ad: adId });

    const total = await base.getCount();
    const data = await base
      .orderBy("e.event_at", "DESC")
      .skip(skip)
      .take(limit)
      .getMany();

    return new PaginatedResult(data, total, page, limit);
  }
}
