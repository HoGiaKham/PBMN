import { Type } from "class-transformer";
import { IsArray, IsNumber, IsString, ValidateNested } from "class-validator";

export class BatchItemDto {
  @IsString()
  url!: string;

  @IsString()
  sessionId!: string;

  @IsNumber()
  size!: number;
}

export class CreateBatchDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BatchItemDto)
  items!: BatchItemDto[];
}
