import { IBaseRepository } from "src/common/base/base.repository.interface";

export { QuickReplyTemplateRepositoryToken } from "src/shared/tokens/di.tokens";
import { QuickReplyTemplateEntity } from "../entities/quick-reply-template.entity";

/**
 * Interface cho QuickReplyTemplate Repository
 * Quản lý các template tin nhắn nhanh theo channel
 */
export interface IQuickReplyTemplateRepository
  extends Omit<
    IBaseRepository<QuickReplyTemplateEntity>,
    "findById" | "update" | "delete"
  > {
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
   * Lấy nhiều templates theo IDs với messages
   */
  findByIdsWithMessages(ids: string[]): Promise<QuickReplyTemplateEntity[]>;

  /**
   * Lấy tất cả template của một channel
   */
  findByChannelId(channelId: string): Promise<QuickReplyTemplateEntity[]>;

  /**
   * Lấy tất cả template của nhiều channels
   */
  findByChannelIds(channelIds: string[]): Promise<QuickReplyTemplateEntity[]>;

  /**
   * Xóa tất cả templates của một channel
   */
  deleteByChannelId(channelId: string): Promise<void>;

  /**
   * Bulk delete templates theo IDs
   */
  bulkDelete(ids: string[]): Promise<void>;

  /**
   * Lấy order lớn nhất của templates trong một channel
   */
  getMaxOrderByChannelId(channelId: string): Promise<number>;
}

