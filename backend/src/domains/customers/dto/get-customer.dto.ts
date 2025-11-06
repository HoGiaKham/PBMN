import { IsOptional, IsEnum, IsString, IsNumber, Min } from "class-validator";
import { Type } from "class-transformer";
import {
  CustomerSource,
  CustomerType,
  CustomerStatus,
} from "src/shared/enums/customer.enums";

export class GetCustomerDto {
  @IsOptional()
  @IsEnum(CustomerSource)
  source?: CustomerSource;

  @IsOptional()
  @IsEnum(CustomerType)
  type?: CustomerType;

  @IsOptional()
  @IsEnum(CustomerStatus)
  status?: CustomerStatus;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number;
}
