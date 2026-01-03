import { PhoneNumberVariants } from "src/common/helper/handle-phone-number.helper";

export interface DetermineCustomerDto {
  phones?: PhoneNumberVariants | null;
  flowId?: string;
  // Facebook page 
  pageId?: string | null;
  conversationId?: string | null;
  channelId?: string | null; 
}

