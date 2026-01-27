import { ProductVariantEntity } from "src/domains/products/domain/entities/product-variant.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { Column, Entity, JoinColumn, ManyToOne } from "typeorm";
import { OrderEntity } from "./order.entity";
import { ProductEntity } from "src/domains/products/domain/entities/product.entity";

/**
 * Entity cho OrderItem (Chi tiết sản phẩm trong đơn hàng)
 */
@Entity("order_items")
export class OrderItemEntity extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "order_id" })
  orderId: string;

  @ManyToOne(() => OrderEntity, (order) => order.items, { onDelete: "CASCADE" })
  @JoinColumn({ name: "order_id" })
  order: OrderEntity;

  @Column({ name: "title" })
  title: string; // Tên sản phẩm

  @Column({ type: "text", nullable: true, name: "subtitle" })
  subtitle?: string; // Mô tả ngắn

  @Column({ nullable: true, name: "tax_name" })
  taxName?: string; // Tên sản phẩm theo thuế

  @Column({ type: "varchar", length: 255, nullable: true, name: "unit" })
  unit?: string | null;

  @Column({ type: "int", name: "quantity" })
  quantity: number; // Số lượng

  @Column({ type: "decimal", precision: 15, scale: 2, name: "price" })
  price: number; // Đơn giá

  @Column({ type: "decimal", precision: 15, scale: 2, name: "total" })
  total: number; // Thành tiền (quantity * price)

  @Column({
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
    name: "discount",
  })
  discount: number; // Giảm giá trên từng sản phẩm

  @Column({
    type: "decimal",
    precision: 10,
    scale: 2,
    default: 0,
    name: "weight",
  })
  weight: number; // Khối lượng (gram)

  @Column({
    type: "decimal",
    precision: 10,
    scale: 2,
    default: 0,
    name: "length",
  })
  length: number; // Chiều dài (cm)

  @Column({
    type: "decimal",
    precision: 10,
    scale: 2,
    default: 0,
    name: "width",
  })
  width: number; // Chiều rộng (cm)

  @Column({
    type: "decimal",
    precision: 10,
    scale: 2,
    default: 0,
    name: "height",
  })
  height: number; // Chiều cao (cm)

  @Column({ nullable: true, name: "image_url" })
  imageUrl?: string; // Hình ảnh sản phẩm

  @Column({ nullable: true, name: "sku" })
  sku?: string; // Mã SKU sản phẩm

  @Column({ nullable: true, name: "product_id" })
  productId?: string; // ID sản phẩm (nếu có)

  @ManyToOne(() => ProductEntity, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "product_id" })
  product?: ProductEntity | null; // Product relation (chỉ lấy id và name)

  @Column({ nullable: true, name: "variant_id" })
  variantId?: string; // ID variant sản phẩm (nếu có)

  @ManyToOne(() => ProductVariantEntity, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "variant_id" })
  variant?: ProductVariantEntity | null; // Variant relation (chỉ lấy id và name)

  @Column({ type: "boolean", default: false, name: "is_gift" })
  isGift: boolean; // Hàng tặng kèm - không tính vào tổng đơn hàng

  @Column({ type: "jsonb", nullable: true, name: "import_metadata" })
  importMetadata?: Record<string, any> | null;
}
