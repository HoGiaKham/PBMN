import { Transform } from "class-transformer";
import { IsNumber } from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";

export class GetConversationsByIdsDto extends PaginatedQuery {
  @Transform(({ value }) => {
    try {
      const arr = JSON.parse(value);
      return Array.isArray(arr) ? arr.map(Number) : [];
    } catch {
      return [];
    }
  })
  @IsNumber({}, { each: true })
  groupIds: number[];
}
