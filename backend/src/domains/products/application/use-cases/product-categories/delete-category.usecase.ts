import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { IProductCategoryRepository } from "../../../domain/repositories/product-category.repository.interface";
import { ProductCategoryRepositoryToken } from "src/shared/tokens/di.tokens";

/**
 * Use case: Xóa product category
 */
@Injectable()
export class DeleteCategoryUseCase {
  constructor(
    @Inject(ProductCategoryRepositoryToken)
    private readonly productCategoryRepository: IProductCategoryRepository,
  ) {}

  async execute(id: string): Promise<void> {
    const category = await this.productCategoryRepository.findById(id);
    if (!category) {
      throw new NotFoundException(`ProductCategory with id ${id} not found`);
    }
    await this.productCategoryRepository.delete(id);
  }
}
