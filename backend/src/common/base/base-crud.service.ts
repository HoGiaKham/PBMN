import { NotFoundException } from "@nestjs/common";
import {
  Repository,
  FindOptionsWhere,
  FindManyOptions,
  ObjectLiteral,
} from "typeorm";

/**
 * Base abstract service cho tất cả CRUD operations
 * Generic - dùng cho bất kỳ entity nào (User, Product, Order, Tag, Comment, etc)
 *
 * @template TEntity - Entity type (must extend ObjectLiteral)
 * @template TCreateDto - DTO cho create operation
 * @template TUpdateDto - DTO cho update operation
 */
export abstract class BaseCrudService<
  TEntity extends ObjectLiteral,
  TCreateDto,
  TUpdateDto,
> {
  constructor(protected readonly repository: Repository<TEntity>) {}

  /**
   * Lấy tất cả records
   * Override để customize query (where, order, relations, etc)
   */
  async findAll(options?: FindManyOptions<TEntity>): Promise<TEntity[]> {
    if (options) {
      return this.repository.find(options);
    }

    return this.repository.find({
      relations: this.getDefaultRelations(),
      order: this.getDefaultOrder() as any,
    });
  }

  /**
   * Lấy một record theo ID
   */
  async findOne(id: number): Promise<TEntity> {
    return this.findOneOrFail({ id } as unknown as FindOptionsWhere<TEntity>);
  }

  /**
   * Tạo record mới
   * Subclass PHẢI override để implement logic cụ thể
   */
  abstract create(userId: number, dto: TCreateDto): Promise<TEntity>;

  /**
   * Cập nhật record
   * Subclass PHẢI override để implement logic cụ thể
   */
  abstract update(
    userId: number,
    id: number,
    dto: TUpdateDto,
  ): Promise<TEntity>;

  /**
   * Xóa record theo ID
   * Subclass có thể override để add permission check (với userId parameter)
   *
   * Base implementation: delete đơn giản không check permission
   * Override signature: delete(userId: number, id: number) cho permission check
   */
  async delete(userId: number, id: number): Promise<void>;
  async delete(idOrUserId: number, id?: number): Promise<void> {
    const actualId = id !== undefined ? id : idOrUserId;
    const result = await this.repository.delete(actualId as any);

    if (result.affected === 0) {
      throw new NotFoundException(`${this.getEntityName()} not found`);
    }
  }

  // ==================== Protected Helpers ====================

  /**
   * Tìm một record hoặc throw NotFoundException
   */
  protected async findOneOrFail(
    where: FindOptionsWhere<TEntity>,
    relations: string[] = [],
  ): Promise<TEntity> {
    const item = await this.repository.findOne({
      where,
      relations: relations.length > 0 ? relations : this.getDefaultRelations(),
    });

    if (!item) {
      throw new NotFoundException(`${this.getEntityName()} not found`);
    }

    return item;
  }

  /**
   * Tên entity - dùng trong error messages
   * Subclass PHẢI override
   */
  protected abstract getEntityName(): string;

  /**
   * Relations mặc định khi query
   * Subclass override nếu cần
   */
  protected getDefaultRelations(): string[] {
    return [];
  }

  /**
   * Order mặc định khi query
   * Subclass override nếu cần
   */
  protected getDefaultOrder(): Record<string, "ASC" | "DESC"> {
    return { createdAt: "ASC" } as any;
  }

  /**
   * Helper: Lấy items theo conversationId (cho conversation features)
   * Dùng chung cho tags, comments, notes, etc
   * Public để subclass có thể expose nếu cần
   */
  async getByConversationId(conversationId: number): Promise<TEntity[]> {
    return this.repository.find({
      where: { conversationId } as unknown as FindOptionsWhere<TEntity>,
      relations: this.getDefaultRelations(),
      order: this.getDefaultOrder() as any,
    });
  }

  /**
   * Helper: Xóa tất cả items theo conversationId (cho conversation features)
   * Dùng chung cho tags, comments, notes, etc
   * Public để subclass có thể expose nếu cần
   */
  async deleteByConversationId(conversationId: number): Promise<void> {
    await this.repository.delete({
      conversationId,
    } as unknown as FindOptionsWhere<TEntity>);
  }
}
