import { IBaseRepository } from "src/common/base/base.repository.interface";
import { TagEntity } from "../entities/tag.entity";

/**
 * Interface cho Tag Repository
 * Quản lý các tag chung trong hệ thống
 */
export interface ITagRepository extends IBaseRepository<TagEntity> {
  /**
   * Tìm tag theo tên
   */
  findByName(name: string): Promise<TagEntity | null>;

  /**
   * Lấy tất cả tags (có thể có filter, pagination sau)
   */
  findAllTags(): Promise<TagEntity[]>;
}

export const TagRepositoryToken = Symbol("ITagRepository");

