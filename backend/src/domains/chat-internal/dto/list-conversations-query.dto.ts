import {
  IsOptional,
  IsString,
  MaxLength
} from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";

export class ListConversationsQueryDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  keyword?: string;
}
