import { PhoneNumberVariants } from "src/common/helper/handle-phone-number.helper";
import { CustomerEntity } from "src/domains/customers/domain/entities/customer.entity";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { ResolvedUserPool } from "../shared/types/assignment.types";

export interface PreparedTelesalesTaskData {
  // Phone data
  allPhones: PhoneNumberVariants;
  extractedPhones: PhoneNumberVariants;
  lastPhone: string;

  // Metadata
  senderName?: string;
  conversationId?: string;
  channelId?: string;
  psid?: string;
  pageId?: string;

  // Customer data
  customer: CustomerEntity | null;
  // isExistingCustomer: boolean;
  isOldCustomer: boolean;

  // Existing task
  existingTask: TelesalesTaskEntity | null;
  preferredAssignedUserId: string | null;

  // Flow and user pool (resolved from channelId)
  userPool: ResolvedUserPool;

  // Metadata
  duplicatePhoneSameChannel: boolean;
  duplicatePhoneDifferentChannel: boolean;
  duplicatePhoneSameFlow: boolean;
  duplicatePhoneDifferentFlow: boolean;
  hasOrder: boolean;
}
