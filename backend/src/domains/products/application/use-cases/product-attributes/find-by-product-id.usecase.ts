import { Inject, Injectable } from "@nestjs/common";
import { ProductAttributeEntity } from "src/domains/products/domain/entities/product-attribute.entity";
import { IProductAttributeRepository } from "src/domains/products/domain/repositories/product-attribute.repository.interface";
import { ProductAttributeRepositoryToken } from "src/shared/tokens/di.tokens";

/**
 * Use case: Lấy danh sách product categories với phân trang và filter
 */
@Injectable()
export class FindByProductIdUseCase {
  constructor(
    @Inject(ProductAttributeRepositoryToken)
    private readonly productAttributeRepository: IProductAttributeRepository,
  ) { }

  async execute(productId: string): Promise<ProductAttributeEntity[]> {
    return this.productAttributeRepository.findByProductId(productId);
  }
}
