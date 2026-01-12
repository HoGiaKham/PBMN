import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { ProductEntity } from "./product.entity";
import { ProductVariantEntity } from "./product-variant.entity";

/**
 * Entity cho Product Accessory (Sản phẩm đi kèm)
 * Lưu trữ danh sách các sản phẩm đi kèm với một sản phẩm chính
 * Ví dụ: Product A đi kèm với Product B, C, D
 */
@Entity("product_accessory")
@Index("idx_product_accessory_main_product_id", ["mainProductId"])
@Index("idx_product_accessory_main_variant_id", ["mainVariantId"])
@Index("idx_product_accessory_accessory_product_id", ["accessoryProductId"])
@Index("idx_product_accessory_accessory_variant_id", ["accessoryVariantId"])
@Index(["mainProductId", "mainVariantId", "accessoryProductId", "accessoryVariantId"], { unique: true }) // Một sản phẩm/variant không thể đi kèm với chính nó hoặc trùng lặp
export class ProductAccessoryEntity extends BaseSnowflakeEntity {
  /**
   * ID của sản phẩm chính (product A)
   */
  @Column({ type: "uuid", name: "main_product_id" })
  mainProductId: string;

  /**
   * ID của variant của sản phẩm chính (nếu có)
   * Nullable vì có thể là product hoặc variant của main product
   * Ví dụ: Product A variant 20L → đi kèm với "20L đựng"
   *        Product A variant 5L → đi kèm với "5L đựng"
   */
  @Column({ type: "uuid", nullable: true, name: "main_variant_id" })
  mainVariantId?: string | null;

  /**
   * ID của sản phẩm đi kèm (product B, C, D...)
   */
  @Column({ type: "uuid", name: "accessory_product_id" })
  accessoryProductId: string;

  /**
   * ID của variant đi kèm (nếu sản phẩm đi kèm là variant)
   * Nullable vì có thể là product hoặc variant
   */
  @Column({ type: "uuid", nullable: true, name: "accessory_variant_id" })
  accessoryVariantId?: string | null;

  /**
   * Số lượng sản phẩm đi kèm (mặc định: 1)
   * Ví dụ: Khi mua 1 sản phẩm A, sẽ đi kèm 2 sản phẩm B
   */
  @Column({ type: "int", default: 1, name: "quantity" })
  quantity: number;

  /**
   * Số lượng sản phẩm đi kèm (mặc định: 1)
   * Ví dụ: Khi mua 1 sản phẩm A, sẽ đi kèm 2 sản phẩm B
   */
  @Column({ type: "boolean", default: false, name: "is_gift" })
  isGift: boolean;

  /**
   * Ghi chú cho sản phẩm đi kèm (optional)
   */
  @Column({ type: "varchar", length: 500, nullable: true, name: "note" })
  note?: string | null;

  /**
   * Quan hệ với sản phẩm chính
   */
  @ManyToOne(() => ProductEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "main_product_id" })
  mainProduct?: ProductEntity;

  /**
   * Quan hệ với variant của sản phẩm chính (nếu có)
   */
  @ManyToOne(() => ProductVariantEntity, { onDelete: "CASCADE", nullable: true })
  @JoinColumn({ name: "main_variant_id" })
  mainVariant?: ProductVariantEntity | null;

  /**
   * Quan hệ với sản phẩm đi kèm
   */
  @ManyToOne(() => ProductEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "accessory_product_id" })
  accessoryProduct?: ProductEntity;

  /**
   * Quan hệ với variant đi kèm (nếu có)
   */
  @ManyToOne(() => ProductVariantEntity, { onDelete: "CASCADE", nullable: true })
  @JoinColumn({ name: "accessory_variant_id" })
  accessoryVariant?: ProductVariantEntity | null;
}
