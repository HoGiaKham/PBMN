import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { ProductEntity } from "../../domain/entities/product.entity";
import { IProductRepository } from "../../domain/repositories/product.repository.interface";
import { IProductCategoryRepository } from "../../domain/repositories/product-category.repository.interface";
import {
  ProductRepositoryToken,
  ProductCategoryRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { UpdateProductDto } from "../dto/update-product.dto";

/**
 * Use case: Cập nhật product
 */
@Injectable()
export class UpdateProductUseCase {
  constructor(
    @Inject(ProductRepositoryToken)
    private readonly productRepository: IProductRepository,
    @Inject(ProductCategoryRepositoryToken)
    private readonly productCategoryRepository: IProductCategoryRepository,
  ) {}

  async execute(
    id: string,
    dto: UpdateProductDto,
  ): Promise<ProductEntity> {
    const product = await this.productRepository.findById(id);
    if (!product) {
      throw new NotFoundException(`Product with id ${id} not found`);
    }

    // Validate category nếu có
    if (dto.categoryId) {
      const category = await this.productCategoryRepository.findById(
        dto.categoryId,
      );
      if (!category) {
        throw new NotFoundException(
          `ProductCategory with id ${dto.categoryId} not found`,
        );
      }
    }

    return this.productRepository.update(id, dto);
  }
}

