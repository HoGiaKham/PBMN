import {
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { IProductAccessoryRepository } from "../../../domain/repositories/product-accessory.repository.interface";
import {
  ProductAccessoryRepositoryToken,
} from "src/shared/tokens/di.tokens";

/**
 * Use case: Xóa sản phẩm đi kèm
 */
@Injectable()
export class DeleteProductAccessoryUseCase {
  constructor(
    @Inject(ProductAccessoryRepositoryToken)
    private readonly productAccessoryRepository: IProductAccessoryRepository,
  ) {}

  async execute(id: string): Promise<void> {
    const accessory = await this.productAccessoryRepository.findById(id);
    if (!accessory) {
      throw new NotFoundException(
        `ProductAccessory with id ${id} not found`,
      );
    }

    await this.productAccessoryRepository.delete(id);
  }
}
