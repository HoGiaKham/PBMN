import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { ProductEntity } from "./product.entity";
import { ProductVariantOptionEntity } from "./product-variant-option.entity";

/**
 * Biến thể sản phẩm (kết hợp các attribute value)
 */
@Entity("product_variant")
@Index("idx_product_variant_product", ["productId"])
@Index("idx_product_variant_product_active", ["productId"], {
  where: `"is_active" = true AND "is_archived" = false`,
})
@Index("idx_product_variant_value_ids_gin", ["attributeValueIds"])
@Index("idx_product_variant_sku_unique", ["sku"], { unique: true })
// @Index("idx_product_variant_code_unique", ["code"], { unique: true })
export class ProductVariantEntity extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "product_id" })
  productId: string;

  @Column({ type: "varchar", length: 128, name: "sku", nullable: true })
  sku: string | null;

  @Column({ type: "varchar", length: 30, name: "code", nullable: true })
  code: string | null;

  @Column({ type: "varchar", length: 255, name: "name", nullable: true })
  name: string | null;

  @Column({
    type: "decimal",
    precision: 15,
    scale: 2,
    name: "price",
  })
  price: number;

  @Column({ nullable: true, name: "tax_name" })
  taxName?: string; // Tên sản phẩm theo thuế

  @Column({ type: "varchar", length: 255, nullable: true, name: "unit" })
  unit?: string | null;

  /**
   * Khối lượng sản phẩm (gram)
   */
  @Column({
    type: "decimal",
    precision: 10,
    scale: 2,
    default: 0,
    nullable: true,
    name: "weight",
  })
  weight?: number | null;

  /**
   * Chiều dài sản phẩm (cm)
   */
  @Column({
    type: "decimal",
    precision: 10,
    scale: 2,
    default: 0,
    nullable: true,
    name: "length",
  })
  length?: number | null;

  /**
   * Chiều rộng sản phẩm (cm)
   */
  @Column({
    type: "decimal",
    precision: 10,
    scale: 2,
    default: 0,
    nullable: true,
    name: "width",
  })
  width?: number | null;

  /**
   * Chiều cao sản phẩm (cm)
   */
  @Column({
    type: "decimal",
    precision: 10,
    scale: 2,
    default: 0,
    nullable: true,
    name: "height",
  })
  height?: number | null;

  @Column({ type: "int", default: 0, name: "stock" })
  stock: number;

  @Column({ type: "boolean", default: true, name: "is_active" })
  isActive: boolean;

  @Column({ type: "boolean", default: false, name: "is_archived" })
  isArchived: boolean;

  @Column({ type: "int", default: 1, name: "version" })
  version: number;

  /**
   * Lưu list attributeValueId để query nhanh bằng GIN
   * Lưu ý: Cần tạo GIN index trong migration: CREATE INDEX idx_product_variant_value_ids_gin ON product_variant USING gin(attribute_value_ids);
   */
  @Column({ type: "jsonb", name: "attribute_value_ids" })
  attributeValueIds: string[];

  /**
   * Hash chuẩn hóa từ attributeValueIds (sắp xếp) để tránh duplicate
   */
  @Column({ type: "varchar", length: 512, name: "attribute_value_hash" })
  attributeValueHash: string;

  @ManyToOne(() => ProductEntity, (product) => product.id, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "product_id" })
  product?: ProductEntity;

  @OneToMany(() => ProductVariantOptionEntity, (option) => option.variant)
  options?: ProductVariantOptionEntity[];

  @Column({
    type: "decimal",
    precision: 5,
    scale: 2,
    name: "tax_percent",
    default: 0,
  })
  taxPercent: number;
}

