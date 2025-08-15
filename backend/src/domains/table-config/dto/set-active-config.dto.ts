import { IsEnum, IsInt } from 'class-validator';
import { TableConfigSource } from '../enums/table-config-context.enum';

export class SetActiveConfigDto {
  @IsInt()
  userId: number;

  @IsEnum(TableConfigSource)
  source: TableConfigSource;

  @IsInt()
  configId: number;
}
