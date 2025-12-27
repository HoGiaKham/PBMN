import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { ProductVariantRepositoryToken } from "src/shared/tokens/di.tokens";
import { DataSource } from "typeorm";
import { ProductVariantEntity } from "../../../domain/entities/product-variant.entity";
import { IProductVariantRepository } from "../../../domain/repositories/product-variant.repository.interface";
import { UpdateProductVariantDto } from "../../dto/update-product-variant.dto";

/**
 * Use case: Cập nhật product variant
 */
@Injectable()
export class UpdateProductVariantUseCase {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(ProductVariantRepositoryToken)
    private readonly productVariantRepository: IProductVariantRepository,
  ) {}

  async execute(
    productId: string,
    variantId: string,
    dto: UpdateProductVariantDto,
  ): Promise<ProductVariantEntity> {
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

      // Update fields
      if (dto.name !== undefined) {
        variant.name = dto.name;
      }
      if (dto.price !== undefined) {
        variant.price = dto.price;
      }
      if (dto.taxName !== undefined) {
        variant.taxName = dto.taxName;
      }
      if (dto.sku !== undefined) {
        variant.sku = dto.sku;
      }
      if (dto.unit !== undefined) {
        variant.unit = dto.unit;
      }
      if (dto.weight !== undefined) {
        variant.weight = dto.weight;
      }
      if (dto.stock !== undefined) {
        variant.stock = dto.stock;
      }
      if (dto.isActive !== undefined) {
        variant.isActive = dto.isActive;
      }

      const updated = await variantRepository.save(variant);
      await queryRunner.commitTransaction();

      return updated;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}

