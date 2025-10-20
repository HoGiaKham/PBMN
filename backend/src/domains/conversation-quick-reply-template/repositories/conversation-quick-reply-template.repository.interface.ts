import { IBaseRepository } from "src/common/base/base.repository.interface";
import { ConversationQuickReplyTemplateEntity } from "../entities/conversation-quick-reply-template.entity";

/**
 * Interface cho ConversationQuickReplyTemplate Repository
 * Quản lý các template tin nhắn nhanh
 */
export interface IConversationQuickReplyTemplateRepository extends Omit<IBaseRepository<ConversationQuickReplyTemplateEntity>, 'findById' | 'update' | 'delete'> {
  /**
   * Tìm một record theo ID (override với string)
   */
  findById(id: string): Promise<ConversationQuickReplyTemplateEntity | null>;

  /**
   * Cập nhật record (override với string)
   */
  update(id: string, data: Partial<ConversationQuickReplyTemplateEntity>): Promise<void>;

  /**
   * Xóa record theo ID (override với string)
   */
  delete(id: string): Promise<boolean>;

  /**
   * Lấy tất cả template của một user
   */
  findAllByUserId(userId: number): Promise<ConversationQuickReplyTemplateEntity[]>;

  /**
   * Lấy template theo ID với messages
   */
  findByIdWithMessages(id: string): Promise<ConversationQuickReplyTemplateEntity | null>;
}

export const ConversationQuickReplyTemplateRepositoryToken = Symbol("IConversationQuickReplyTemplateRepository");
