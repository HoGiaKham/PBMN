import { ProductEntity } from "../entities/product.entity";

export interface IProductRepository {
  findAll(params: {
    categoryId?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: ProductEntity[];
    total: number;
    page: number;
    limit: number;
  }>;

  findById(id: string): Promise<ProductEntity | null>;

  create(data: Partial<ProductEntity>): Promise<ProductEntity>;

  update(id: string, data: Partial<ProductEntity>): Promise<ProductEntity>;

  delete(id: string): Promise<void>;
}

