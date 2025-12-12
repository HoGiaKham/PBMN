import { ConversationEntity } from "../../domain/entities/conversation.entity";
import { ConversationAdClickEntity } from "src/domains/conversation-ad-clicks/entities/conversation-ad-click.entity";

export interface ConversationWithAdClicks extends ConversationEntity {
  adClicks?: ConversationAdClickEntity[];
}
