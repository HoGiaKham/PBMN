import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { ProductVariantEntity } from "./product-variant.entity";
import { ProductAttributeEntity } from "./product-attribute.entity";
import { ProductAttributeValueEntity } from "./product-attribute-value.entity";

/**
 * Liên kết giữa variant và attribute/value
 */
@Entity("product_variant_option")
@Index("idx_variant_option_variant", ["variantId"])
@Index("idx_variant_option_attribute_value", ["attributeValueId"])
@Index("idx_variant_option_product_attribute_value", ["productId", "attributeValueId"])
@Index("idx_variant_option_variant_attribute_unique", ["variantId", "attributeId"], {
  unique: true,
})
export class ProductVariantOptionEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid", name: "product_id" })
  productId: string;

  @Column({ type: "uuid", name: "variant_id" })
  variantId: string;

  @Column({ type: "uuid", name: "attribute_id" })
  attributeId: string;

  @Column({ type: "uuid", name: "attribute_value_id" })
  attributeValueId: string;

  @ManyToOne(() => ProductVariantEntity, (variant) => variant.options, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "variant_id" })
  variant?: ProductVariantEntity;

  @ManyToOne(() => ProductAttributeEntity, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "attribute_id" })
  attribute?: ProductAttributeEntity;

  @ManyToOne(() => ProductAttributeValueEntity, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "attribute_value_id" })
  attributeValue?: ProductAttributeValueEntity;
}

