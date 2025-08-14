import { IsEnum, IsInt, IsOptional } from 'class-validator';
import { TableConfigScope } from '../entities/table-config.entity';

export class ListTableConfigQueryDto {
  @IsOptional() @IsInt()
  ownerId?: number;

  @IsOptional() @IsEnum(TableConfigScope)
  scope?: TableConfigScope;
}
