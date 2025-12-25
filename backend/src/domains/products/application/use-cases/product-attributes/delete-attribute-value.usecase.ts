import { Injectable, NotFoundException } from "@nestjs/common";
import { DataSource } from "typeorm";
import { ProductAttributeEntity } from "../../../domain/entities/product-attribute.entity";
import { ProductAttributeValueEntity } from "../../../domain/entities/product-attribute-value.entity";

/**
 * Use case: Xóa product attribute value (soft delete)
 */
@Injectable()
export class DeleteAttributeValueUseCase {
  constructor(
    private readonly dataSource: DataSource,
  ) {}

  async execute(
    productId: string,
    attributeId: string,
    valueId: string,
  ): Promise<void> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction("READ COMMITTED");

    try {
      const attributeRepository = queryRunner.manager.getRepository(ProductAttributeEntity);
      const valueRepository = queryRunner.manager.getRepository(ProductAttributeValueEntity);

      // Verify attribute exists and belongs to product
      const attribute = await attributeRepository.findOne({
        where: { id: attributeId, productId, isArchived: false },
      });

      if (!attribute) {
        throw new NotFoundException(
          `Product attribute with id ${attributeId} not found`,
        );
      }

      // Find the value
      const value = await valueRepository.findOne({
        where: { id: valueId, attributeId, isArchived: false },
      });

      if (!value) {
        throw new NotFoundException(
          `Product attribute value with id ${valueId} not found`,
        );
      }

      // Soft delete the value
      value.isArchived = true;
      value.version += 1;
      await valueRepository.save(value);

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}

