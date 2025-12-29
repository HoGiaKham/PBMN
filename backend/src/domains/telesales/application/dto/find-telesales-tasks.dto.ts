import { Transform } from "class-transformer";
import { IsDateString, IsEnum, IsOptional, IsString } from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";

export enum TelesalesTaskOrderBy {
  CREATED_AT = "createdAt",
  UPDATED_AT = "updatedAt",
}

export enum TelesalesTaskOrderDirection {
  ASC = "ASC",
  DESC = "DESC",
}

export enum DateFilterType {
  CREATED_AT = "createdAt", // Filter theo ngày tạo task
  ORDER_CREATED_AT = "orderCreatedAt", // Filter theo ngày chốt đơn
}

export class FindTelesalesTasksDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  phone?: string; // Search theo số điện thoại

  @IsOptional()
  @IsString()
  customerName?: string; // Search theo tên khách hàng

  @IsOptional()
  @IsString()
  status?: string; // Search theo trạng thái (code hoặc statusId)

  @IsOptional()
  @IsUUID7()
  statusId?: string; // Search theo statusId (single)

  @IsOptional()
  @Transform(({ value }) => {
    if (!value) return undefined;
    // case 1: ?statusIds=id1&statusIds=id2 → Nest sẽ đưa vào array sẵn
    if (Array.isArray(value)) return value;
    // case 2: ?statusIds=["id1","id2"] (JSON string)
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed;
      return [parsed];
    } catch {
      // case 3: ?statusIds=id1,id2 (comma-separated)
      return value.split(",").map((v: string) => v.trim());
    }
  })
  @IsUUID7({ each: true })
  statusIds?: string[]; // Search theo nhiều statusIds

  @IsOptional()
  @IsUUID7()
  assignedUserId?: string; // Search theo user được assign

  @IsOptional()
  @IsUUID7()
  adsUserId?: string; // Search theo nhân viên digital marketing ads

  @IsOptional()
  @IsEnum(TelesalesTaskSourceType)
  sourceType?: TelesalesTaskSourceType; // Search theo nguồn dữ liệu

  @IsOptional()
  @IsString()
  search?: string; // General search (phone, customerName, metadata)

  @IsOptional()
  @IsUUID7()
  flowId?: string; // Filter theo flow ID

  @IsOptional()
  @IsUUID7()
  groupId?: string; // Filter theo group ID

  @IsOptional()
  @IsDateString()
  fromDate?: string; // Filter theo thời gian (từ ngày) - ISO string

  @IsOptional()
  @IsDateString()
  toDate?: string; // Filter theo thời gian (đến ngày) - ISO string

  @IsOptional()
  @IsEnum(DateFilterType)
  dateFilterType?: DateFilterType; // Loại filter: createdAt hoặc orderCreatedAt

  @IsOptional()
  @IsDateString()
  orderFromDate?: string; // Filter theo ngày tạo đơn hàng (từ ngày) - ISO string (deprecated, dùng dateFilterType thay thế)

  @IsOptional()
  @IsDateString()
  orderToDate?: string; // Filter theo ngày tạo đơn hàng (đến ngày) - ISO string (deprecated, dùng dateFilterType thay thế)

  @IsOptional()
  @Transform(({ value }) => {
    if (value === "true" || value === true) return true;
    if (value === "false" || value === false) return false;
    return undefined;
  })
  hasOrder?: boolean; // Filter theo có đơn hàng hay không (true: có đơn hàng, false: không có đơn hàng)

  @IsOptional()
  @IsEnum(TelesalesTaskOrderBy)
  orderBy?: TelesalesTaskOrderBy; // Sắp xếp theo: createdAt, updatedAt

  @IsOptional()
  @IsEnum(TelesalesTaskOrderDirection)
  orderDirection?: TelesalesTaskOrderDirection; // Hướng sắp xếp: ASC, DESC

  @IsOptional()
  @Transform(({ value }) => {
    if (value === "true" || value === true) return true;
    if (value === "false" || value === false) return false;
    return undefined;
  })
  isPendingInteraction?: boolean; // Filter theo isPendingInteraction (true: có, false: không, undefined: không check)

  @IsOptional()
  @Transform(({ value }) => {
    if (value === "true" || value === true) return true;
    if (value === "false" || value === false) return false;
    return undefined;
  })
  isUnassigned?: boolean; // Filter theo tác nghiệp chưa được gán (flowId, assignedUserId, groupUserId đều null)

  @IsOptional()
  @Transform(({ value }) => {
    if (value === "true" || value === true) return true;
    if (value === "false" || value === false) return false;
    return undefined;
  })
  isUnassignedAdsUser?: boolean; // Filter theo tác nghiệp chưa được gán adsUser (adsUserId IS NULL)
}

