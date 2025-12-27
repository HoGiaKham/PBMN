import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { IProductRepository } from "../../../domain/repositories/product.repository.interface";
import { ProductRepositoryToken } from "src/shared/tokens/di.tokens";

/**
 * Use case: Xóa product
 */
@Injectable()
export class DeleteProductUseCase {
  constructor(
    @Inject(ProductRepositoryToken)
    private readonly productRepository: IProductRepository,
  ) {}

  async execute(id: string): Promise<void> {
    const product = await this.productRepository.findById(id);
    if (!product) {
      throw new NotFoundException(`Product with id ${id} not found`);
    }
    await this.productRepository.delete(id);
  }
}
