import {
  Column,
  Entity,
  Index,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { ProductEntity } from "./product.entity";
import { ProductAttributeValueEntity } from "./product-attribute-value.entity";

/**
 * Thuộc tính của product dùng để sinh biến thể (color, size,...)
 */
@Entity("product_attribute")
@Index("idx_product_attribute_product", ["productId"])
@Index("idx_product_attribute_product_code", ["productId", "code"], {
  unique: true,
})
export class ProductAttributeEntity extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "product_id" })
  productId: string;

  @Column({ type: "varchar", length: 64, name: "code" })
  code: string;

  @Column({ type: "varchar", length: 128, name: "name" })
  name: string;

  @Column({ type: "int", default: 0, name: "sort_order" })
  sortOrder: number;

  @Column({ type: "int", default: 1, name: "version" })
  version: number;

  @Column({ type: "boolean", default: false, name: "is_archived" })
  isArchived: boolean;

  @ManyToOne(() => ProductEntity, (product) => product.id, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "product_id" })
  product?: ProductEntity;

  @OneToMany(
    () => ProductAttributeValueEntity,
    (valueEntity) => valueEntity.attribute,
  )
  values?: ProductAttributeValueEntity[];
}

