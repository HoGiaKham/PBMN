import { InjectRepository } from "@nestjs/typeorm";
import { Injectable } from "@nestjs/common";
import { Repository } from "typeorm";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { BatchFilterDto } from "../dto/batch-filter.dto";
import { WorkflowBatch } from "../../domain/entities/workflow-batch.entity";

/**
 * Use case: Lấy danh sách batches với phân trang
 */
@Injectable()
export class ListBatchesUseCase {
  constructor(
    @InjectRepository(WorkflowBatch)
    private readonly batchRepo: Repository<WorkflowBatch>,
  ) {}

  async execute(q: BatchFilterDto): Promise<PaginatedResult<WorkflowBatch>> {
    const { page, limit, batchId, businessDate, batchKey } = q;
    const skip = (page - 1) * limit;

    const countQB = this.batchRepo.createQueryBuilder("b");
    if (batchId) countQB.andWhere("b.id = :bid", { bid: batchId });
    if (businessDate)
      countQB.andWhere("b.business_date = :bd", { bd: businessDate });
    if (batchKey) countQB.andWhere("b.batch_key = :bk", { bk: batchKey });
    const total = await countQB.getCount();

    const dataQB = this.batchRepo.createQueryBuilder("b");
    if (batchId) dataQB.andWhere("b.id = :bid", { bid: batchId });
    if (businessDate)
      dataQB.andWhere("b.business_date = :bd", { bd: businessDate });
    if (batchKey) dataQB.andWhere("b.batch_key = :bk", { bk: batchKey });

    const data = await dataQB
      .orderBy("b.window_start", "DESC")
      .skip(skip)
      .take(limit)
      .getMany();

    return new PaginatedResult(data, total, page, limit);
  }
}
