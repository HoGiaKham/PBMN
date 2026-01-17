import { ProductEntity } from "../entities/product.entity";

export interface IProductRepository {
  // Cập nhật params cho hàm findAll
  findAll(params: {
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
  }>;

  findById(id: string): Promise<ProductEntity | null>;

  create(data: Partial<ProductEntity>): Promise<ProductEntity>;

  update(id: string, data: Partial<ProductEntity>): Promise<ProductEntity>;

  delete(id: string): Promise<void>;
}