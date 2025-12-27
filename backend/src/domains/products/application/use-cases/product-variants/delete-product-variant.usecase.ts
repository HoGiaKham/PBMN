import { Injectable, NotFoundException } from "@nestjs/common";
import { DataSource } from "typeorm";
import { ProductVariantEntity } from "../../../domain/entities/product-variant.entity";

/**
 * Use case: Xóa product variant (soft delete)
 */
@Injectable()
export class DeleteProductVariantUseCase {
  constructor(
    private readonly dataSource: DataSource,
  ) { }

  async execute(productId: string, variantId: string): Promise<void> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction("READ COMMITTED");

    try {
      const variantRepository = queryRunner.manager.getRepository(ProductVariantEntity);

      const variant = await variantRepository.findOne({
        where: { id: variantId, productId, isArchived: false },
      });

      if (!variant) {
        throw new NotFoundException(
          `Product variant with id ${variantId} not found`,
        );
      }

      // Soft delete variant
      variant.isArchived = true;
      variant.version += 1;
      await variantRepository.save(variant);

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}

