import { EntityManager } from "typeorm";
import { ProductAttributeEntity } from "../entities/product-attribute.entity";
import { ProductAttributeValueEntity } from "../entities/product-attribute-value.entity";

export interface AttributeWithValues {
  attribute: ProductAttributeEntity;
  values: ProductAttributeValueEntity[];
}

export interface IProductAttributeRepository {

  /**
   * Lấy danh sách attributes + values của product
   */
  findByProductId(productId: string): Promise<ProductAttributeEntity[]>;


  /**
   * Tạo mới hoặc cập nhật attributes + values trong transaction
   * Nếu có id thì update, không có id thì insert mới
   */
  upsertTree(
    productId: string,
    attributes: Array<{
      id?: string;
      code: string;
      name: string;
      sortOrder?: number;
      values: Array<{ id?: string; value: string; sortOrder?: number }>;
    }>,
    manager: EntityManager,
  ): Promise<AttributeWithValues[]>;
}

