import { IsEnum, IsInt } from 'class-validator';
import { TableConfigSource } from '../enums/table-config-context.enum';

export class SetActiveConfigDto {

  @IsEnum(TableConfigSource)
  source: TableConfigSource;

  @IsInt()
  configId: number;
}
