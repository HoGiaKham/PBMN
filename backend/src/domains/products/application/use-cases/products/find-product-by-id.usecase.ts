import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { ProductEntity } from "../../../domain/entities/product.entity";
import { IProductRepository } from "../../../domain/repositories/product.repository.interface";
import { ProductRepositoryToken } from "src/shared/tokens/di.tokens";

/**
 * Use case: Lấy product theo ID
 */
@Injectable()
export class FindProductByIdUseCase {
  constructor(
    @Inject(ProductRepositoryToken)
    private readonly productRepository: IProductRepository,
  ) {}

  async execute(id: string): Promise<ProductEntity> {
    const product = await this.productRepository.findById(id);
    if (!product) {
      throw new NotFoundException(`Product with id ${id} not found`);
    }
    return product;
  }
}
