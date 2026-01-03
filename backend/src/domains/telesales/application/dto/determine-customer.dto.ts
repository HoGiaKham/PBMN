import { PhoneNumberVariants } from "src/common/helper/handle-phone-number.helper";

export interface DetermineCustomerDto {
  phones: PhoneNumberVariants;
  psid?: string;
  pageId?: string;
  conversationId?: string;
  channelId?: string;
  flowId?: string;
}

