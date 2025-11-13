import { IsOptional, IsString } from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";

export class WorkflowRunsQueryDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  runId?: string;

  @IsOptional()
  @IsString()
  batchId?: string;
}


