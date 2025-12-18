import { IsOptional, IsString } from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";

export default class FilterTemplateCampaignDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  name?: string;
}

