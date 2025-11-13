import { IsOptional, IsString } from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";

export class WorkflowAccountRunsQueryDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  accountRunId?: string;

  @IsOptional()
  @IsString()
  runId?: string;
}


