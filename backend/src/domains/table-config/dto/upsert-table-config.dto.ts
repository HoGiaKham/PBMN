import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { TableConfigScope } from '../entities/table-config.entity';
import { TableConfigSource } from '../enums';

class TableConfigColumnDto {
  @IsInt() columnId: number;
  @IsInt() @Min(0) orderIndex: number;
  @IsOptional() @IsInt() width?: number;
}

export class UpsertTableConfigDto {
  @IsString() @IsNotEmpty() name: string;
  @IsOptional() @IsInt() ownerId?: number;
  @IsEnum(TableConfigSource) source: TableConfigSource;
  @IsEnum(TableConfigScope) scope: TableConfigScope = TableConfigScope.USER;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TableConfigColumnDto)
  columns: TableConfigColumnDto[];
}
