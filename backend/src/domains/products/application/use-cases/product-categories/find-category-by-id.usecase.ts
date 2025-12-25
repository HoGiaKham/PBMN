import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { ProductCategoryEntity } from "../../../domain/entities/product-category.entity";
import { IProductCategoryRepository } from "../../../domain/repositories/product-category.repository.interface";
import { ProductCategoryRepositoryToken } from "src/shared/tokens/di.tokens";

/**
 * Use case: Lấy product category theo ID
 */
@Injectable()
export class FindCategoryByIdUseCase {
  constructor(
    @Inject(ProductCategoryRepositoryToken)
    private readonly productCategoryRepository: IProductCategoryRepository,
  ) {}

  async execute(id: string): Promise<ProductCategoryEntity> {
    const category = await this.productCategoryRepository.findById(id);
    if (!category) {
      throw new NotFoundException(`ProductCategory with id ${id} not found`);
    }
    return category;
  }
}
