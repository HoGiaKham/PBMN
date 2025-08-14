import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Min, ValidateNested } from 'class-validator';
import { TableConfigScope } from '../entities/table-config.entity';

class TableConfigColumnDto {
  @IsInt() columnId: number;
  @IsBoolean() selected: boolean;
  @IsBoolean() visible: boolean;
  @IsInt() @Min(0) orderIndex: number;
  @IsOptional() @IsInt() width?: number;
  @IsOptional() @IsBoolean() pinned?: boolean;
}

export class UpsertTableConfigDto {
  @IsString() @IsNotEmpty() name: string;
  @IsOptional() @IsInt() ownerId?: number;
  @IsEnum(TableConfigScope) scope: TableConfigScope = TableConfigScope.USER;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TableConfigColumnDto)
  columns: TableConfigColumnDto[];
}
