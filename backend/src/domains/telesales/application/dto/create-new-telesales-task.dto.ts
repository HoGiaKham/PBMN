import { PhoneNumberVariants } from "src/common/helper/handle-phone-number.helper";
import { TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";
import { TelesalesTaskMetadata } from "../../domain/entities/telesales-task.entity";
import { ResolvedUserPool } from "../shared/types/assignment.types";

export interface CreateNewTaskDto {
  lastPhone: string;
  allPhones: PhoneNumberVariants;
  senderName?: string;
  customerId?: string;
  isOldCustomer: boolean;
  sourceType: TelesalesTaskSourceType;
  metadata: TelesalesTaskMetadata;
  userPool: ResolvedUserPool;
  adsUserId?: string;
  preferredAssignedUserId?: string | null;
}
