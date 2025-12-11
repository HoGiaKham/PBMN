import { Inject, Injectable, ConflictException } from "@nestjs/common";
import { ProductCategoryEntity } from "../../domain/entities/product-category.entity";
import { IProductCategoryRepository } from "../../domain/repositories/product-category.repository.interface";
import { ProductCategoryRepositoryToken } from "src/shared/tokens/di.tokens";
import { CreateProductCategoryDto } from "../dto/create-product-category.dto";

/**
 * Use case: Tạo product category mới
 */
@Injectable()
export class CreateCategoryUseCase {
  constructor(
    @Inject(ProductCategoryRepositoryToken)
    private readonly productCategoryRepository: IProductCategoryRepository,
  ) {}

  async execute(
    dto: CreateProductCategoryDto,
  ): Promise<ProductCategoryEntity> {
    // Check if category name already exists
    const existingCategory = await this.productCategoryRepository.findByName(
      dto.name,
    );
    if (existingCategory) {
      throw new ConflictException(
        `ProductCategory with name ${dto.name} already exists`,
      );
    }

    return this.productCategoryRepository.create(dto);
  }
}

