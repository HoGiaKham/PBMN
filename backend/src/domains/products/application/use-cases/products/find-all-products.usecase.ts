import { Inject, Injectable } from "@nestjs/common";
import { ProductEntity } from "../../../domain/entities/product.entity";
import { IProductRepository } from "../../../domain/repositories/product.repository.interface";
import { ProductRepositoryToken } from "src/shared/tokens/di.tokens";
import { GetProductDto } from "../../dto/get-product.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

/**
 * Use case: Lấy danh sách products với phân trang và filter
 */
@Injectable()
export class FindAllProductsUseCase {
  constructor(
    @Inject(ProductRepositoryToken)
    private readonly productRepository: IProductRepository,
  ) {}

  async execute(dto: GetProductDto): Promise<PaginatedResult<ProductEntity>> {
    const result = await this.productRepository.findAll({
      page: dto.page,
      limit: dto.limit,
      search: dto.search,
      categoryId: dto.categoryId,
      taxName: dto.taxName,
      unit: dto.unit,
      isActive: dto.isActive,
      outOfStock: dto.outOfStock,
      fromDate: dto.fromDate,
      toDate: dto.toDate,
    });

    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }
}
