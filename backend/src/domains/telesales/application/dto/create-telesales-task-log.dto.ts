import {
  IsBoolean,
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
} from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import { TelesalesActivityType } from "src/shared/enums/telesales.enums";

export class CreateTelesalesTaskLogDto {
  @IsUUID7()
  taskId: string;

  @IsEnum(TelesalesActivityType)
  activityType: TelesalesActivityType;

  @IsOptional()
  @IsUUID7()
  userId?: string | null;

  @IsOptional()
  @IsUUID7()
  fromStatusId?: string | null;

  @IsOptional()
  @IsUUID7()
  toStatusId?: string | null;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsBoolean()
  isScheduler?: boolean;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any> | null;
}
