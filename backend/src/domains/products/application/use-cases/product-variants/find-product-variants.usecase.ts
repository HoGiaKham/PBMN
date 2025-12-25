import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { ProductRepositoryToken } from "src/shared/tokens/di.tokens";
import { IProductRepository } from "../../../domain/repositories/product.repository.interface";
import { IProductVariantRepository } from "../../../domain/repositories/product-variant.repository.interface";
import { ProductVariantEntity } from "../../../domain/entities/product-variant.entity";
import { ProductVariantRepositoryToken } from "src/shared/tokens/di.tokens";

/**
 * Use case: Lấy danh sách variant của một product phục vụ build UI chọn biến thể
 */
@Injectable()
export class FindProductVariantsUseCase {
  constructor(
    @Inject(ProductRepositoryToken)
    private readonly productRepository: IProductRepository,
    @Inject(ProductVariantRepositoryToken)
    private readonly productVariantRepository: IProductVariantRepository,
  ) {}

  async execute(productId: string): Promise<ProductVariantEntity[]> {
    const product = await this.productRepository.findById(productId);
    // isArchived có thể undefined nếu column chưa tồn tại (select: false)
    if (!product || product.isArchived === true) {
      throw new NotFoundException(
        `Product with id ${productId} not found or archived`,
      );
    }

    return this.productVariantRepository.findByProductId(productId);
  }
}

