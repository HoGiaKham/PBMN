import {
  Inject,
  Injectable,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { ProductCategoryEntity } from "../../../domain/entities/product-category.entity";
import { IProductCategoryRepository } from "../../../domain/repositories/product-category.repository.interface";
import { ProductCategoryRepositoryToken } from "src/shared/tokens/di.tokens";
import { UpdateProductCategoryDto } from "../../dto/update-product-category.dto";

/**
 * Use case: Cập nhật product category
 */
@Injectable()
export class UpdateCategoryUseCase {
  constructor(
    @Inject(ProductCategoryRepositoryToken)
    private readonly productCategoryRepository: IProductCategoryRepository,
  ) {}

  async execute(
    id: string,
    dto: UpdateProductCategoryDto,
  ): Promise<ProductCategoryEntity> {
    const category = await this.productCategoryRepository.findById(id);
    if (!category) {
      throw new NotFoundException(`ProductCategory with id ${id} not found`);
    }

    // Check if new name conflicts with existing category
    if (dto.name && dto.name !== category.name) {
      const existingCategory = await this.productCategoryRepository.findByName(
        dto.name,
      );
      if (existingCategory) {
        throw new ConflictException(
          `ProductCategory with name ${dto.name} already exists`,
        );
      }
    }

    return this.productCategoryRepository.update(id, dto);
  }
}
