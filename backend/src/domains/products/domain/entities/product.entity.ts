import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { ProductCategoryEntity } from "./product-category.entity";
import { ProductAccessoryEntity } from "./product-accessory.entity";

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
// Lưu ý: Index partial với WHERE clause sẽ được tạo trong migration
// CREATE INDEX idx_product_active_not_archived ON product (is_active) WHERE is_active = true AND is_archived = false;
@Index("idx_product_active", ["isActive"])
// @Index("idx_product_code_unique", ["code"], { unique: true })
export class ProductEntity extends BaseSnowflakeEntity {
  @Column({ name: "code", nullable: true })
  code: string;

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

  /**
   * Lưu ý: Tạm thời dùng select: false cho đến khi migration được chạy và tạo column is_archived.
   * Sau khi migration chạy xong, bỏ select: false và đổi lại thành required với default: false
   */
  @Column({
    type: "boolean",
    default: false,
    name: "is_archived",
    select: false, // Tạm thời không select cho đến khi column tồn tại trong DB
  })
  isArchived: boolean;

  @Column({ type: "int", default: 1, name: "version" })
  version: number;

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

  @Column({
    type: "decimal",
    precision: 5,
    scale: 2,
    name: "tax_percent",
    default: 0,
  })
  taxPercent: number;

  /**
   * Danh sách sản phẩm đi kèm (khi product này là sản phẩm chính)
   */
  @OneToMany(
    () => ProductAccessoryEntity,
    (accessory) => accessory.mainProduct,
  )
  accessories?: ProductAccessoryEntity[];
}
