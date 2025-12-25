import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { ProductEntity } from "../../../domain/entities/product.entity";
import { IProductRepository } from "../../../domain/repositories/product.repository.interface";
import { IProductCategoryRepository } from "../../../domain/repositories/product-category.repository.interface";
import {
  ProductRepositoryToken,
  ProductCategoryRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { CreateProductDto } from "../../dto/create-product.dto";

/**
 * Use case: Tạo product mới
 */
@Injectable()
export class CreateProductUseCase {
  constructor(
    @Inject(ProductRepositoryToken)
    private readonly productRepository: IProductRepository,
    @Inject(ProductCategoryRepositoryToken)
    private readonly productCategoryRepository: IProductCategoryRepository,
  ) {}

  async execute(dto: CreateProductDto): Promise<ProductEntity> {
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

    return this.productRepository.create(dto);
  }
}
