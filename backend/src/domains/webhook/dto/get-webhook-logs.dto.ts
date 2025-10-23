import { IsOptional, IsString } from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
export class GetWebhookLogsDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  source?: string;

  @IsOptional()
  @IsString()
  event?: string;

  @IsOptional()
  @IsString()
  search?: string;
}
