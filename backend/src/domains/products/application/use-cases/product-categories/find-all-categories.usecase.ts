import { Inject, Injectable } from "@nestjs/common";
import { ProductCategoryEntity } from "../../../domain/entities/product-category.entity";
import { IProductCategoryRepository } from "../../../domain/repositories/product-category.repository.interface";
import { ProductCategoryRepositoryToken } from "src/shared/tokens/di.tokens";
import { GetProductCategoryDto } from "../../dto/get-product-category.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

/**
 * Use case: Lấy danh sách product categories với phân trang và filter
 */
@Injectable()
export class FindAllCategoriesUseCase {
  constructor(
    @Inject(ProductCategoryRepositoryToken)
    private readonly productCategoryRepository: IProductCategoryRepository,
  ) {}

  async execute(
    dto: GetProductCategoryDto,
  ): Promise<PaginatedResult<ProductCategoryEntity>> {
    const result = await this.productCategoryRepository.findAll({
      search: dto.search,
      page: dto.page,
      limit: dto.limit,
    });

    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }
}
