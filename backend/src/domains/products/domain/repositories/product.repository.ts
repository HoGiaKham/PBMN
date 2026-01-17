import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, Brackets } from "typeorm";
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
    taxName?: string;
    unit?: string;
    isActive?: boolean;
    outOfStock?: boolean;
    fromDate?: string;
    toDate?: string;
  }): Promise<{
    data: ProductEntity[];
    total: number;
    page: number;
    limit: number;
  }> {
    const { 
      categoryId, search, page = 1, limit = 20,
      taxName, unit, isActive, outOfStock, fromDate, toDate 
    } = params;

    const queryBuilder = this.repository.createQueryBuilder("product");

    if (categoryId) {
      queryBuilder.andWhere("product.categoryId = :categoryId", { categoryId });
    }

    if (search) {
      // Lấy giá trị search, bỏ dấu -> nếu dùng được cái search-match thì dùng luôn (file đó chưa merge)
      const keywords = search.split(',').map(k => k.trim()).filter(k => k);
      
      if (keywords.length > 0) {
        queryBuilder.andWhere(new Brackets(qb => {
          keywords.forEach((keyword, index) => {
            const paramName = `search_${index}`;
            const query = `(product.code ILIKE :${paramName} OR product.name ILIKE :${paramName})`;
            
            if (index === 0) {
              qb.where(query, { [paramName]: `%${keyword}%` });
            } else {
              qb.orWhere(query, { [paramName]: `%${keyword}%` });
            }
          });
        }));
      }
    }
    if (taxName) {
      queryBuilder.andWhere("product.taxName ILIKE :taxName", { taxName: `%${taxName}%` });
    }

    if (unit) {
      queryBuilder.andWhere("product.unit ILIKE :unit", { unit: `%${unit}%` });
    }

    if (isActive !== undefined) {
      queryBuilder.andWhere("product.isActive = :isActive", { isActive });
    }

    if (outOfStock) {
      queryBuilder.andWhere("product.quantity = 0");
    }

    if (fromDate) {
      queryBuilder.andWhere("product.createdAt >= :fromDate", { fromDate });
    } 

    if (toDate) {
      queryBuilder.andWhere("product.createdAt <= :toDate", { toDate: `${toDate} 23:59:59` });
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
