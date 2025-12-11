import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ProductCategoryEntity } from "../entities/product-category.entity";
import { IProductCategoryRepository } from "./product-category.repository.interface";

@Injectable()
export class ProductCategoryRepository implements IProductCategoryRepository {
  constructor(
    @InjectRepository(ProductCategoryEntity)
    private readonly repository: Repository<ProductCategoryEntity>,
  ) {}

  async findAll(params: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: ProductCategoryEntity[];
    total: number;
    page: number;
    limit: number;
  }> {
    const { search, page = 1, limit = 20 } = params;

    const queryBuilder = this.repository.createQueryBuilder("category");

    if (search) {
      queryBuilder.andWhere(
        "(category.name ILIKE :search OR category.description ILIKE :search)",
        { search: `%${search}%` },
      );
    }

    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit).orderBy("category.createdAt", "DESC");

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async findById(id: string): Promise<ProductCategoryEntity | null> {
    return this.repository.findOne({ where: { id } });
  }

  async findByName(name: string): Promise<ProductCategoryEntity | null> {
    return this.repository.findOne({ where: { name } });
  }

  async create(
    data: Partial<ProductCategoryEntity>,
  ): Promise<ProductCategoryEntity> {
    const category = this.repository.create(data);
    return this.repository.save(category);
  }

  async update(
    id: string,
    data: Partial<ProductCategoryEntity>,
  ): Promise<ProductCategoryEntity> {
    await this.repository.update(id, data);
    const category = await this.repository.findOne({ where: { id } });
    if (!category) {
      throw new Error(`ProductCategory with id ${id} not found`);
    }
    return category;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}

