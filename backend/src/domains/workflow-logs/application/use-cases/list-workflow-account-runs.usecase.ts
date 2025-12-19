import { InjectRepository } from "@nestjs/typeorm";
import { Injectable } from "@nestjs/common";
import { Repository } from "typeorm";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { WorkflowAccountRunsQueryDto } from "../dto/workflow-account-runs-query.dto";
import { WorkflowAccountRun } from "../../domain/entities/workflow-account-run.entity";

/**
 * Use case: Lấy danh sách workflow account runs với phân trang
 */
@Injectable()
export class ListWorkflowAccountRunsUseCase {
  constructor(
    @InjectRepository(WorkflowAccountRun)
    private readonly accRepo: Repository<WorkflowAccountRun>,
  ) {}

  async execute(
    q: WorkflowAccountRunsQueryDto,
  ): Promise<PaginatedResult<WorkflowAccountRun>> {
    const { page, limit, accountRunId, runId } = q;
    const skip = (page - 1) * limit;

    const base = this.accRepo.createQueryBuilder("a");
    if (accountRunId) base.andWhere("a.id = :aid", { aid: accountRunId });
    if (runId) base.andWhere("a.workflow_run_id = :rid", { rid: runId });

    const total = await base.getCount();
    const data = await base
      .orderBy("a.started_at", "DESC")
      .skip(skip)
      .take(limit)
      .getMany();

    return new PaginatedResult(data, total, page, limit);
  }
}
