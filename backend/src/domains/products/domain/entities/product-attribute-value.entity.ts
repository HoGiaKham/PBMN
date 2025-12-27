import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { ProductAttributeEntity } from "./product-attribute.entity";

/**
 * Giá trị của một thuộc tính (red, blue, size M,...)
 */
@Entity("product_attribute_value")
@Index("idx_attribute_value_attribute", ["attributeId"])
@Index("idx_attribute_value_attribute_value", ["attributeId", "value"], {
  unique: true,
})
export class ProductAttributeValueEntity extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "attribute_id" })
  attributeId: string;

  @Column({ type: "varchar", length: 128, name: "value" })
  value: string;

  @Column({ type: "int", default: 0, name: "sort_order" })
  sortOrder: number;

  @Column({ type: "int", default: 1, name: "version" })
  version: number;

  @Column({ type: "boolean", default: false, name: "is_archived" })
  isArchived: boolean;

  @ManyToOne(() => ProductAttributeEntity, (attribute) => attribute.values, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "attribute_id" })
  attribute?: ProductAttributeEntity;
}

