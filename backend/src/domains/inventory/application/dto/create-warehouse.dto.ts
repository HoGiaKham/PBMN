import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";
import { WarehouseStatus } from "../../domain/enums/warehouse-status.enum";

export class CreateWarehouseDto {
  @IsNotEmpty({ message: "Mã kho không được để trống" })
  @IsString()
  @MaxLength(50)
  code: string;

  @IsNotEmpty({ message: "Tên kho không được để trống" })
  @IsString()
  @MaxLength(255)
  name: string;

  @IsNotEmpty({ message: "Địa chỉ kho không được để trống" })
  @IsString()
  address: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  phoneNumber?: string;

  @IsOptional()
  @IsEnum(WarehouseStatus)
  status?: WarehouseStatus;
}