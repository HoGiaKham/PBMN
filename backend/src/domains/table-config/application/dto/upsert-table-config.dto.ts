import { Type } from "class-transformer";
import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from "class-validator";
import { TableConfigScope } from "../../domain/entities/table-config.entity";
import { TableConfigSource } from "../../enums";

class TableConfigColumnDto {
  @IsString()
  @Type(() => String)
  columnId: string;
  @IsInt() @Min(0) orderIndex: number;
  @IsOptional() @IsInt() width?: number;
}

export class UpsertTableConfigDto {
  @IsString() @IsNotEmpty() name: string;
  @IsOptional()
  @IsString()
  @Type(() => String)
  ownerId?: string;
  @IsEnum(TableConfigSource) source: TableConfigSource;
  @IsEnum(TableConfigScope) scope: TableConfigScope = TableConfigScope.USER;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TableConfigColumnDto)
  columns: TableConfigColumnDto[];
}

