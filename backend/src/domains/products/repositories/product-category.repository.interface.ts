import { ProductCategoryEntity } from "../entities/product-category.entity";

export interface IProductCategoryRepository {
  findAll(params: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: ProductCategoryEntity[];
    total: number;
    page: number;
    limit: number;
  }>;

  findById(id: string): Promise<ProductCategoryEntity | null>;

  findByName(name: string): Promise<ProductCategoryEntity | null>;

  create(data: Partial<ProductCategoryEntity>): Promise<ProductCategoryEntity>;

  update(id: string, data: Partial<ProductCategoryEntity>): Promise<ProductCategoryEntity>;

  delete(id: string): Promise<void>;
}

