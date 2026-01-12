import { ArrayNotEmpty, IsArray } from 'class-validator';
import { IsUUID7 } from 'src/common/validators/is-uuid7.validator';

export class CreateManualVatInvoiceDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID7({ each: true })
  orderIds: string[];

}
