import {
  IsString,
  IsOptional,
  IsBoolean,
  IsEnum,
  IsNumber,
  IsObject,
  Min,
  Max,
} from "class-validator";
import { Type } from "class-transformer";
import { CommissionType, KpiConfig } from "../../domain/entities/employee-flow-commission.entity";

export class CreateEmployeeFlowCommissionDto {
  @IsString()
  employeeId: string; // ID nhân viên

  @IsString()
  flowId: string; // ID flow

  @IsEnum(CommissionType)
  commissionType: CommissionType; // Loại hoa hồng

  @IsNumber()
  @Min(0)
  commissionValue: number; // Giá trị hoa hồng

  @IsOptional()
  @IsObject()
  kpiConfig?: KpiConfig; // Cấu hình KPI

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean; // Trạng thái active

  @IsOptional()
  @IsString()
  notes?: string; // Ghi chú
}
