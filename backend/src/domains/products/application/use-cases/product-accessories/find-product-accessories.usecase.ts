import { Inject, Injectable } from "@nestjs/common";
import { ProductAccessoryEntity } from "../../../domain/entities/product-accessory.entity";
import { IProductAccessoryRepository } from "../../../domain/repositories/product-accessory.repository.interface";
import {
  ProductAccessoryRepositoryToken,
} from "src/shared/tokens/di.tokens";

/**
 * Use case: Lấy danh sách sản phẩm đi kèm của một sản phẩm chính
 */
@Injectable()
export class FindProductAccessoriesUseCase {
  constructor(
    @Inject(ProductAccessoryRepositoryToken)
    private readonly productAccessoryRepository: IProductAccessoryRepository,
  ) {}

  async execute(mainProductId: string): Promise<ProductAccessoryEntity[]> {
    return this.productAccessoryRepository.findByMainProductId(mainProductId);
  }

  async executeByVariantId(mainVariantId: string): Promise<ProductAccessoryEntity[]> {
    return this.productAccessoryRepository.findByMainVariantId(mainVariantId);
  }
}
