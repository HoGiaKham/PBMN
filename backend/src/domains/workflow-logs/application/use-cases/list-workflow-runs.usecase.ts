import { InjectRepository } from "@nestjs/typeorm";
import { Injectable } from "@nestjs/common";
import { Repository } from "typeorm";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { WorkflowRunsQueryDto } from "../dto/workflow-runs-query.dto";
import { WorkflowRun } from "../../domain/entities/workflow-run.entity";

/**
 * Use case: Lấy danh sách workflow runs với phân trang
 */
@Injectable()
export class ListWorkflowRunsUseCase {
  constructor(
    @InjectRepository(WorkflowRun)
    private readonly runRepo: Repository<WorkflowRun>,
  ) {}

  async execute(
    q: WorkflowRunsQueryDto,
  ): Promise<PaginatedResult<WorkflowRun>> {
    const { page, limit, runId, batchId } = q;
    const skip = (page - 1) * limit;

    const base = this.runRepo.createQueryBuilder("r");
    if (runId) base.andWhere("r.id = :rid", { rid: runId });
    if (batchId) base.andWhere("r.batch_id = :bid", { bid: batchId });

    const total = await base.getCount();
    const data = await base
      .orderBy("r.started_at", "DESC")
      .skip(skip)
      .take(limit)
      .getMany();

    return new PaginatedResult(data, total, page, limit);
  }
}
