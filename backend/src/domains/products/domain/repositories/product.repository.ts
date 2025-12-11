import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ProductEntity } from "../entities/product.entity";
import { IProductRepository } from "./product.repository.interface";

@Injectable()
export class ProductRepository implements IProductRepository {
  constructor(
    @InjectRepository(ProductEntity)
    private readonly repository: Repository<ProductEntity>,
  ) {}

  async findAll(params: {
    categoryId?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: ProductEntity[];
    total: number;
    page: number;
    limit: number;
  }> {
    const { categoryId, search, page = 1, limit = 20 } = params;

    const queryBuilder = this.repository.createQueryBuilder("product");

    if (categoryId) {
      queryBuilder.andWhere("product.categoryId = :categoryId", { categoryId });
    }

    if (search) {
      queryBuilder.andWhere(
        "(product.name ILIKE :search OR product.taxName ILIKE :search)",
        { search: `%${search}%` },
      );
    }

    const skip = (page - 1) * limit;
    queryBuilder
      .leftJoinAndSelect("product.category", "category")
      .skip(skip)
      .take(limit)
      .orderBy("product.createdAt", "DESC");

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async findById(id: string): Promise<ProductEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ["category"],
    });
  }

  async create(data: Partial<ProductEntity>): Promise<ProductEntity> {
    const product = this.repository.create(data);
    return this.repository.save(product);
  }

  async update(
    id: string,
    data: Partial<ProductEntity>,
  ): Promise<ProductEntity> {
    await this.repository.update(id, data);
    const product = await this.repository.findOne({
      where: { id },
      relations: ["category"],
    });
    if (!product) {
      throw new Error(`Product with id ${id} not found`);
    }
    return product;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}

