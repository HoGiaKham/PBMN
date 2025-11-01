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
    channelId: number,
  ): Promise<TagEntity | null>;

  /**
   * Lấy tất cả tags của một channel
   */
  findByChannelId(channelId: number): Promise<TagEntity[]>;

  /**
   * Lấy tất cả tags của nhiều channels
   */
  findByChannelIds(channelIds: number[]): Promise<TagEntity[]>;

  /**
   * Lấy tags theo danh sách IDs
   */
  findByIds(ids: number[]): Promise<TagEntity[]>;

  /**
   * Tạo nhiều tags cùng lúc (bulk insert)
   */
  bulkCreate(tags: Array<Partial<TagEntity>>): Promise<TagEntity[]>;

  /**
   * Cập nhật nhiều tags cùng lúc (bulk update)
   */
  bulkUpdate(
    updates: Array<{ id: number; data: Partial<TagEntity> }>,
  ): Promise<void>;

  /**
   * Xóa nhiều tags cùng lúc (bulk delete)
   */
  bulkDelete(ids: number[]): Promise<void>;
}

export const TagRepositoryToken = Symbol("ITagRepository");
