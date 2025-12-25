import { Inject, Injectable } from "@nestjs/common";
import { IProductAttributeRepository } from "src/domains/products/domain/repositories/product-attribute.repository.interface";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { ProductAttributeRepositoryToken } from "src/shared/tokens/di.tokens";
import { DataSource } from "typeorm";
import { UpsertProductAttributeDto } from "../../dto/upsert-product-attribute.dto";

/**
 * Use case: Tạo product category mới
 */
@Injectable()
export class UpsertProductAttributeUseCase {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(ProductAttributeRepositoryToken)
    private readonly productAttributeRepository: IProductAttributeRepository,
  ) { }

  async execute(dto: UpsertProductAttributeDto): Promise<HttpResult> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction("READ COMMITTED");

    try {

      const result = await this.productAttributeRepository.upsertTree(
        dto.productId,
        dto.attributes,
        queryRunner.manager,
      );

      await queryRunner.commitTransaction();
      
      return {
        success: true,
        message: "Product attribute created successfully",
        data: result,
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      return {
        success: false,
        message: "Failed to create product attribute",
        errorCode: "FAILED_TO_CREATE_PRODUCT_ATTRIBUTE",
        details: error,
      }
    } finally {
      await queryRunner.release();
    }
  }
}
