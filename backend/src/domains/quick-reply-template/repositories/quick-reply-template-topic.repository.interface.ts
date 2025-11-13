import { IBaseRepository } from "src/common/base/base.repository.interface";

export { QuickReplyTemplateTopicRepositoryToken } from "src/shared/tokens/di.tokens";
import { QuickReplyTemplateTopicEntity } from "../entities/quick-reply-template-topic.entity";

/**
 * Interface cho QuickReplyTemplateTopic Repository
 */
export interface IQuickReplyTemplateTopicRepository
  extends Omit<
    IBaseRepository<QuickReplyTemplateTopicEntity>,
    "findById" | "update" | "delete"
  > {
  /**
   * Tìm một record theo ID (override với string)
   */
  findById(id: string): Promise<QuickReplyTemplateTopicEntity | null>;

  /**
   * Cập nhật record (override với string)
   */
  update(
    id: string,
    data: Partial<QuickReplyTemplateTopicEntity>,
  ): Promise<void>;

  /**
   * Xóa record theo ID (override với string)
   */
  delete(id: string): Promise<boolean>;

  /**
   * Tìm topic theo tên và channelId
   */
  findByNameAndChannelId(
    name: string,
    channelId: string,
  ): Promise<QuickReplyTemplateTopicEntity | null>;

  /**
   * Lấy tất cả topics của một channel
   */
  findByChannelId(channelId: string): Promise<QuickReplyTemplateTopicEntity[]>;

  /**
   * Lấy tất cả topics của nhiều channels
   */
  findByChannelIds(
    channelIds: string[],
  ): Promise<QuickReplyTemplateTopicEntity[]>;

  /**
   * Tạo nhiều topics cùng lúc
   */
  bulkCreate(
    data: Partial<QuickReplyTemplateTopicEntity>[],
  ): Promise<QuickReplyTemplateTopicEntity[]>;
}

