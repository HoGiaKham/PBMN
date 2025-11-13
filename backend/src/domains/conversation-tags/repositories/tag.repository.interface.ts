import { IBaseRepository } from "src/common/base/base.repository.interface";
import { TagEntity } from "../entities/tag.entity";

/**
 * Interface cho Tag Repository
 * Quản lý các tag theo channel
 */
export interface ITagRepository extends IBaseRepository<TagEntity> {
  /**
   * Tìm tag theo tên và channelId
   */
  findByNameAndChannelId(
    name: string,
    channelId: string,
  ): Promise<TagEntity | null>;

  /**
   * Lấy tất cả tags của một channel
   */
  findByChannelId(channelId: string): Promise<TagEntity[]>;

  /**
   * Lấy tất cả tags của nhiều channels
   */
  findByChannelIds(channelIds: string[]): Promise<TagEntity[]>;

  /**
   * Lấy tags theo danh sách IDs
   */
  findByIds(ids: string[]): Promise<TagEntity[]>;

  /**
   * Tạo nhiều tags cùng lúc (bulk insert)
   */
  bulkCreate(tags: Array<Partial<TagEntity>>): Promise<TagEntity[]>;

  /**
   * Cập nhật nhiều tags cùng lúc (bulk update)
   */
  bulkUpdate(
    updates: Array<{ id: string; data: Partial<TagEntity> }>,
  ): Promise<void>;

  /**
   * Xóa nhiều tags cùng lúc (bulk delete)
   */
  bulkDelete(ids: string[]): Promise<void>;
}

export { TagRepositoryToken } from "src/shared/tokens/di.tokens";
