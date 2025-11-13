import { Column, Entity, JoinColumn, ManyToOne } from "typeorm";
import { OrderEntity } from "./order.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

/**
 * Entity cho OrderItem (Chi tiết sản phẩm trong đơn hàng)
 */
@Entity("order_items")
export class OrderItemEntity extends BaseSnowflakeEntity {
  @Column({ type: "bigint", name: "order_id" })
  orderId: string;

  @ManyToOne(() => OrderEntity, (order) => order.items, { onDelete: "CASCADE" })
  @JoinColumn({ name: "order_id" })
  order: OrderEntity;

  @Column({ name: "title" })
  title: string; // Tên sản phẩm

  @Column({ type: "text", nullable: true, name: "subtitle" })
  subtitle?: string; // Mô tả ngắn

  @Column({ type: "int", name: "quantity" })
  quantity: number; // Số lượng

  @Column({ type: "decimal", precision: 15, scale: 2, name: "price" })
  price: number; // Đơn giá

  @Column({ type: "decimal", precision: 15, scale: 2, name: "total" })
  total: number; // Thành tiền (quantity * price)

  @Column({ nullable: true, name: "image_url" })
  imageUrl?: string; // Hình ảnh sản phẩm

  @Column({ nullable: true, name: "sku" })
  sku?: string; // Mã SKU sản phẩm

  @Column({ nullable: true, name: "product_id" })
  productId?: string; // ID sản phẩm (nếu có)
}
