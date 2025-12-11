import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { ProductCategoryEntity } from "./product-category.entity";

/**
 * Entity cho Product (Sản phẩm)
 * Lưu ý: Khi price thay đổi, các đơn hàng đã tạo sẽ không bị ảnh hưởng
 * vì giá được snapshot vào order_items.price tại thời điểm tạo đơn hàng
 */
@Entity("product")
@Index("idx_product_name", ["name"])
@Index("idx_product_category_id", ["categoryId"])
@Index("idx_product_tax_name", ["taxName"])
@Index(["categoryId", "name"]) // Composite index cho query theo category và name
export class ProductEntity extends BaseSnowflakeEntity {
  @Column({ name: "name" })
  name: string;

  @Column({ type: "int", default: 0, name: "quantity" })
  quantity: number;

  @Column({
    type: "decimal",
    precision: 15,
    scale: 2,
    name: "price",
  })
  price: number;

  @Column({ nullable: true, name: "tax_name" })
  taxName?: string; // Tên sản phẩm theo thuế

  @Column({ type: "uuid", nullable: true, name: "category_id" })
  categoryId?: string | null;

  @Column({ type: "boolean", default: true, name: "is_active" })
  isActive: boolean;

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

  @Column({ type: "jsonb", nullable: true, name: "import_metadata" })
  importMetadata?: Record<string, any> | null;

  @ManyToOne(() => ProductCategoryEntity, (category) => category.products, {
    nullable: true,
    onDelete: "SET NULL",
  })
  @JoinColumn({ name: "category_id" })
  category?: ProductCategoryEntity | null;
}
