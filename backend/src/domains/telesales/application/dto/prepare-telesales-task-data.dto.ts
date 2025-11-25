import { PhoneNumberVariants } from "src/common/helper/handle-phone-number.helper";
import { TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";
import { TelesalesTaskMetadata } from "../../domain/entities/telesales-task.entity";

export class PrepareTelesalesTaskDataDto {
  allPhoneNumbers: PhoneNumberVariants;
  newPhoneNumbers: PhoneNumberVariants;
  sourceType: TelesalesTaskSourceType;
  metadata: TelesalesTaskMetadata;
}

