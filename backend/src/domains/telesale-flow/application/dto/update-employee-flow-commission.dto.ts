import {
  IsOptional,
  IsBoolean,
  IsEnum,
  IsNumber,
  IsObject,
  IsString,
  Min,
} from "class-validator";
import { Type } from "class-transformer";
import { CommissionType, KpiConfig } from "../../domain/entities/employee-flow-commission.entity";

export class UpdateEmployeeFlowCommissionDto {
  @IsOptional()
  @IsEnum(CommissionType)
  commissionType?: CommissionType; // Loại hoa hồng

  @IsOptional()
  @IsNumber()
  @Min(0)
  commissionValue?: number; // Giá trị hoa hồng

  @IsOptional()
  @IsObject()
  kpiConfig?: KpiConfig | null; // Cấu hình KPI

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean; // Trạng thái active

  @IsOptional()
  @IsString()
  notes?: string; // Ghi chú
}
