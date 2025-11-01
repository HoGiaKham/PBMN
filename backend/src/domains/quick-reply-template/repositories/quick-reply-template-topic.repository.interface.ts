import { IBaseRepository } from "src/common/base/base.repository.interface";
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
    channelId: number,
  ): Promise<QuickReplyTemplateTopicEntity | null>;

  /**
   * Lấy tất cả topics của một channel
   */
  findByChannelId(channelId: number): Promise<QuickReplyTemplateTopicEntity[]>;

  /**
   * Lấy tất cả topics của nhiều channels
   */
  findByChannelIds(
    channelIds: number[],
  ): Promise<QuickReplyTemplateTopicEntity[]>;

  /**
   * Tạo nhiều topics cùng lúc
   */
  bulkCreate(
    data: Partial<QuickReplyTemplateTopicEntity>[],
  ): Promise<QuickReplyTemplateTopicEntity[]>;
}

export const QuickReplyTemplateTopicRepositoryToken = Symbol(
  "IQuickReplyTemplateTopicRepository",
);
