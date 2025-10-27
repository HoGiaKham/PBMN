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
  findByNameAndChannelId(name: string, channelId: number): Promise<TagEntity | null>;

  /**
   * Lấy tất cả tags của một channel
   */
  findByChannelId(channelId: number): Promise<TagEntity[]>;

  /**
   * Lấy tất cả tags của nhiều channels
   */
  findByChannelIds(channelIds: number[]): Promise<TagEntity[]>;
}

export const TagRepositoryToken = Symbol("ITagRepository");

