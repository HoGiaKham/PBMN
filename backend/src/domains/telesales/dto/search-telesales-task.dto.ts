import { IsOptional, IsString, IsUUID } from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";

export class SearchTelesalesTaskDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  phone?: string; // Search theo số điện thoại

  @IsOptional()
  @IsString()
  status?: string; // Search theo trạng thái

  @IsOptional()
  @IsUUID()
  userId?: string; // Search theo user đảm nhận

  @IsOptional()
  @IsUUID()
  adsUserId?: string; // Search theo nhân viên digital marketing ads
}

