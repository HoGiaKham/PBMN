import { IsOptional, IsString } from "class-validator";
import { FindAddressQueryDto } from "./find-address-query.dto";

export class FindDistrictsQueryDto extends FindAddressQueryDto {
  @IsOptional()
  @IsString()
  provinceId?: string;
}

