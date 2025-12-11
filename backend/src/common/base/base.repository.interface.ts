import { FindManyOptions, FindOptionsWhere, ObjectLiteral } from "typeorm";

/**
 * Base Repository Interface
 * Định nghĩa contract chuẩn cho tất cả repositories
 *
 * @template TEntity - Entity type (must extend ObjectLiteral)
 */
export interface IBaseRepository<TEntity extends ObjectLiteral> {
  /**
   * Tìm tất cả records
   */
  findAll(options?: FindManyOptions<TEntity>): Promise<TEntity[]>;

  /**
   * Tìm một record theo ID
   */
  findById(id: string | number): Promise<TEntity | null>;

  /**
   * Tìm một record theo điều kiện
   */
  findOne(where: FindOptionsWhere<TEntity>): Promise<TEntity | null>;

  /**
   * Tìm nhiều records theo điều kiện
   */
  findMany(where: FindOptionsWhere<TEntity>): Promise<TEntity[]>;

  /**
   * Tạo record mới
   */
  create(data: Partial<TEntity>): Promise<TEntity>;

  /**
   * Cập nhật record
   */
  update(id: string | number, data: Partial<TEntity>): Promise<void>;

  /**
   * Upsert record (insert hoặc update)
   */
  upsert(data: Partial<TEntity>, conflictPaths: string[]): Promise<void>;

  /**
   * Xóa record theo ID
   */
  delete(id: string | number): Promise<boolean>;

  /**
   * Xóa nhiều records theo điều kiện
   */
  deleteMany(where: FindOptionsWhere<TEntity>): Promise<number>;

  /**
   * Đếm số lượng records
   */
  count(where?: FindOptionsWhere<TEntity>): Promise<number>;

  /**
   * Kiểm tra record có tồn tại không
   */
  exists(where: FindOptionsWhere<TEntity>): Promise<boolean>;

  /**
   * Lưu entity (create hoặc update)
   */
  save(entity: TEntity): Promise<TEntity>;
}
