import {
  Repository,
  FindManyOptions,
  FindOptionsWhere,
  ObjectLiteral,
} from "typeorm";
import { IBaseRepository } from "./base.repository.interface";

/**
 * Base Repository Implementation với TypeORM
 * Implement IBaseRepository interface
 *
 * Tất cả repositories kế thừa class này để có sẵn CRUD operations
 *
 * @template TEntity - Entity type (must extend ObjectLiteral)
 */
export abstract class BaseRepository<TEntity extends ObjectLiteral>
  implements IBaseRepository<TEntity>
{
  constructor(protected readonly repository: Repository<TEntity>) {}

  async findAll(options?: FindManyOptions<TEntity>): Promise<TEntity[]> {
    return this.repository.find(options);
  }

  async findById(id: string | number): Promise<TEntity | null> {
    return this.repository.findOne({
      where: { id } as unknown as FindOptionsWhere<TEntity>,
    });
  }

  async findOne(where: FindOptionsWhere<TEntity>): Promise<TEntity | null> {
    return this.repository.findOne({ where });
  }

  async findMany(where: FindOptionsWhere<TEntity>): Promise<TEntity[]> {
    return this.repository.find({ where });
  }

  async create(data: Partial<TEntity>): Promise<TEntity> {
    const entity = this.repository.create(data as any);
    return this.repository.save(entity) as unknown as Promise<TEntity>;
  }

  async update(id: string | number, data: Partial<TEntity>): Promise<void> {
    await this.repository.update(id, data as any);
  }

  async upsert(data: Partial<TEntity>, conflictPaths: string[]): Promise<void> {
    await this.repository.upsert(data, {
      conflictPaths,
      skipUpdateIfNoValuesChanged: true,
    });
  }

  async delete(id: string | number): Promise<boolean> {
    const result = await this.repository.delete(id);
    return (result.affected ?? 0) > 0;
  }

  async deleteMany(where: FindOptionsWhere<TEntity>): Promise<number> {
    const result = await this.repository.delete(where);
    return result.affected || 0;
  }

  async count(where?: FindOptionsWhere<TEntity>): Promise<number> {
    return this.repository.count({ where });
  }

  async exists(where: FindOptionsWhere<TEntity>): Promise<boolean> {
    const count = await this.repository.count({ where });
    return count > 0;
  }

  async save(entity: TEntity): Promise<TEntity> {
    return this.repository.save(entity) as unknown as Promise<TEntity>;
  }
}
