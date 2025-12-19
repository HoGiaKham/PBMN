import { ColumnGroup } from "../entities/column-group.entity";
import { MetadataOptions } from "../../application/types/meta-data-options.type";

export const COLUMN_GROUP_REPOSITORY_TOKEN = "COLUMN_GROUP_REPOSITORY";

/**
 * Repository interface cho ColumnGroup
 * Định nghĩa các operations liên quan đến ColumnGroup
 */
export interface IColumnGroupRepository {
  /**
   * Tìm tất cả column groups với metadata options
   * @param options - MetadataOptions để filter và join columns
   * @returns Danh sách ColumnGroup (đã sort theo sortOrder, id)
   */
  findMetadata(options: MetadataOptions): Promise<ColumnGroup[]>;

  /**
   * Tìm tất cả column groups
   */
  findAll(): Promise<ColumnGroup[]>;

  /**
   * Tìm column group theo ID
   */
  findById(id: string): Promise<ColumnGroup | null>;
}
