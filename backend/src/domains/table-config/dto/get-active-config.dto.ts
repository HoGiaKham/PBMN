import { IsEnum, IsInt } from 'class-validator';
import { TableConfigContext } from '../enums/table-config-context.enum';

export class GetActiveConfigQueryDto {
	@IsInt()
	userId: number;

	@IsEnum(TableConfigContext)
	context: TableConfigContext;
}
