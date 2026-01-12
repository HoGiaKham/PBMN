import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { ProductEntity } from "./product.entity";

/**
 * Entity cho Product Accessory (Sản phẩm đi kèm)
 * Lưu trữ danh sách các sản phẩm đi kèm với một sản phẩm chính
 * Ví dụ: Product A đi kèm với Product B, C, D
 */
@Entity("product_accessory")
@Index("idx_product_accessory_main_product_id", ["mainProductId"])
@Index("idx_product_accessory_accessory_product_id", ["accessoryProductId"])
@Index(["mainProductId", "accessoryProductId"], { unique: true }) // Một sản phẩm không thể đi kèm với chính nó hoặc trùng lặp
export class ProductAccessoryEntity extends BaseSnowflakeEntity {
  /**
   * ID của sản phẩm chính (product A)
   */
  @Column({ type: "uuid", name: "main_product_id" })
  mainProductId: string;

  /**
   * ID của sản phẩm đi kèm (product B, C, D...)
   */
  @Column({ type: "uuid", name: "accessory_product_id" })
  accessoryProductId: string;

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
   * Quan hệ với sản phẩm đi kèm
   */
  @ManyToOne(() => ProductEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "accessory_product_id" })
  accessoryProduct?: ProductEntity;
}
