import { IBaseRepository } from "src/common/base/base.repository.interface";
import { QuickReplyTemplateEntity } from "../entities/quick-reply-template.entity";

/**
 * Interface cho QuickReplyTemplate Repository
 * Quản lý các template tin nhắn nhanh theo channel
 */
export interface IQuickReplyTemplateRepository extends Omit<IBaseRepository<QuickReplyTemplateEntity>, 'findById' | 'update' | 'delete'> {
  /**
   * Tìm một record theo ID (override với string)
   */
  findById(id: string): Promise<QuickReplyTemplateEntity | null>;

  /**
   * Cập nhật record (override với string)
   */
  update(id: string, data: Partial<QuickReplyTemplateEntity>): Promise<void>;

  /**
   * Xóa record theo ID (override với string)
   */
  delete(id: string): Promise<boolean>;

  /**
   * Lấy template theo ID với messages
   */
  findByIdWithMessages(id: string): Promise<QuickReplyTemplateEntity | null>;

  /**
   * Lấy tất cả template của một channel
   */
  findByChannelId(channelId: number): Promise<QuickReplyTemplateEntity[]>;

  /**
   * Lấy tất cả template của nhiều channels
   */
  findByChannelIds(channelIds: number[]): Promise<QuickReplyTemplateEntity[]>;
}

export const QuickReplyTemplateRepositoryToken = Symbol("IQuickReplyTemplateRepository");

