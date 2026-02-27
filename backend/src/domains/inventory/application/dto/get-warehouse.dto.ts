import { IsOptional, IsString, IsEnum } from 'class-validator';
import { PaginatedQuery } from 'src/shared/dtos/paginated-query.dto'; 
import { WarehouseStatus } from '../../domain/enums/warehouse-status.enum';

export class GetWarehousesDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(WarehouseStatus)
  status?: WarehouseStatus;
}