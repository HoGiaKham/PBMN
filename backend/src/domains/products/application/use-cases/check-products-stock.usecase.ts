import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { ProductEntity } from "../../domain/entities/product.entity";
import { IProductRepository } from "../../domain/repositories/product.repository.interface";
import { ProductRepositoryToken } from "src/shared/tokens/di.tokens";
import { CheckProductsStockDto } from "../dto/check-products-stock.dto";

/**
 * Use case: Kiểm tra số lượng tồn kho của một list products
 */
@Injectable()
export class CheckProductsStockUseCase {
  constructor(
    @Inject(ProductRepositoryToken)
    private readonly productRepository: IProductRepository,
  ) {}

  async execute(dto: CheckProductsStockDto): Promise<
    Array<{
      productId: string;
      productName: string;
      currentQuantity: number;
      isAvailable: boolean;
    }>
  > {
    if (!dto.productIds || dto.productIds.length === 0) {
      return [];
    }

    const results: Array<{
      productId: string;
      productName: string;
      currentQuantity: number;
      isAvailable: boolean;
    }> = [];

    for (const productId of dto.productIds) {
      const product = await this.productRepository.findById(productId);

      if (!product) {
        throw new NotFoundException(`Product with id ${productId} not found`);
      }

      results.push({
        productId: product.id,
        productName: product.name,
        currentQuantity: product.quantity || 0,
        isAvailable: product.isActive && (product.quantity || 0) > 0,
      });
    }

    return results;
  }
}
