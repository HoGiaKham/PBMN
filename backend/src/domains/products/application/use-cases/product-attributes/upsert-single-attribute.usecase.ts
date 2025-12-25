import { Inject, Injectable } from "@nestjs/common";
import { IProductAttributeRepository } from "src/domains/products/domain/repositories/product-attribute.repository.interface";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { ProductAttributeRepositoryToken } from "src/shared/tokens/di.tokens";
import { DataSource } from "typeorm";
import { UpsertSingleAttributeDto } from "../../dto/upsert-single-attribute.dto";

/**
 * Use case: Upsert single product attribute
 */
@Injectable()
export class UpsertSingleAttributeUseCase {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(ProductAttributeRepositoryToken)
    private readonly productAttributeRepository: IProductAttributeRepository,
  ) { }

  async execute(
    productId: string,
    attributeId: string | undefined,
    dto: UpsertSingleAttributeDto,
  ): Promise<HttpResult> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction("READ COMMITTED");

    try {
      const result = await this.productAttributeRepository.upsertTree(
        productId,
        [
          {
            id: attributeId,
            code: dto.code,
            name: dto.name,
            sortOrder: dto.sortOrder,
            values: dto.values,
          },
        ],
        queryRunner.manager,
      );

      await queryRunner.commitTransaction();

      return {
        success: true,
        message: attributeId
          ? "Product attribute updated successfully"
          : "Product attribute created successfully",
        data: result[0],
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      return {
        success: false,
        message: "Failed to upsert product attribute",
        errorCode: "FAILED_TO_UPSERT_PRODUCT_ATTRIBUTE",
        details: error,
      };
    } finally {
      await queryRunner.release();
    }
  }
}

