import { IsEnum, IsString } from "class-validator";
import { Type } from "class-transformer";
import { TableConfigSource } from "../../enums/table-config-context.enum";

export class SetActiveConfigDto {
  @IsEnum(TableConfigSource)
  source: TableConfigSource;

  @IsString()
  @Type(() => String)
  configId: string;
}

