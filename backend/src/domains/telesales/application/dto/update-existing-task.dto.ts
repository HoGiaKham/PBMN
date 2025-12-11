import { PhoneNumberVariants } from "src/common/helper/handle-phone-number.helper";
import {
  TelesalesTaskEntity,
  TelesalesTaskMetadata,
} from "../../domain/entities/telesales-task.entity";

export interface UpdateExistingTaskDto {
  existingTask: TelesalesTaskEntity;
  lastPhone: string;
  allPhones: PhoneNumberVariants;
  senderName?: string;
  isOldCustomer: boolean;
  isPendingInteraction?: boolean;
  mergedMetadata: TelesalesTaskMetadata;
  conversationId?: string;
  psid?: string;
  flowId?: string | null;
}
