import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { IProductAttributeRepository } from "src/domains/products/domain/repositories/product-attribute.repository.interface";
import { ProductAttributeRepositoryToken } from "src/shared/tokens/di.tokens";
import { DataSource } from "typeorm";
import { ProductAttributeEntity } from "../../../domain/entities/product-attribute.entity";
import { ProductAttributeValueEntity } from "../../../domain/entities/product-attribute-value.entity";

/**
 * Use case: Xóa product attribute (soft delete)
 */
@Injectable()
export class DeleteAttributeUseCase {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(ProductAttributeRepositoryToken)
    private readonly productAttributeRepository: IProductAttributeRepository,
  ) {}

  async execute(productId: string, attributeId: string): Promise<void> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction("READ COMMITTED");

    try {
      const attributeRepository = queryRunner.manager.getRepository(ProductAttributeEntity);
      const valueRepository = queryRunner.manager.getRepository(ProductAttributeValueEntity);

      const attribute = await attributeRepository.findOne({
        where: { id: attributeId, productId, isArchived: false },
        relations: ["values"],
      });

      if (!attribute) {
        throw new NotFoundException(
          `Product attribute with id ${attributeId} not found`,
        );
      }

      // Archive attribute
      attribute.isArchived = true;
      attribute.version += 1;
      await attributeRepository.save(attribute);

      // Archive all values
      if (attribute.values && attribute.values.length > 0) {
        attribute.values.forEach((v) => {
          v.isArchived = true;
          v.version += 1;
        });
        await valueRepository.save(attribute.values);
      }

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}

