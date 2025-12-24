import { EntityManager } from "typeorm";
import { ProductAttributeEntity } from "../entities/product-attribute.entity";
import { ProductAttributeValueEntity } from "../entities/product-attribute-value.entity";

export interface AttributeWithValues {
  attribute: ProductAttributeEntity;
  values: ProductAttributeValueEntity[];
}

export interface IProductAttributeRepository {
  /**
   * Tạo mới attributes + values trong transaction
   */
  createTree(
    productId: string,
    attributes: Array<{
      code: string;
      name: string;
      sortOrder?: number;
      values: Array<{ value: string; sortOrder?: number }>;
    }>,
    manager: EntityManager,
  ): Promise<AttributeWithValues[]>;
}

