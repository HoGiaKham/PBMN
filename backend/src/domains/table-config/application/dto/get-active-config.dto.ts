import { IsEnum } from "class-validator";
import { TableConfigSource } from "../../enums/table-config-context.enum";

export class GetActiveConfigQueryDto {
  @IsEnum(TableConfigSource)
  source: TableConfigSource;
}

