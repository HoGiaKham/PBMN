import { Column, Entity, JoinColumn, ManyToOne, Index } from "typeorm";
import { OrderShipmentEntity } from "./order-shipment.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { OrderItemEntity } from "./order-item.entity";

/**
 * Entity cho Order Shipment Item (Chi tiết kiện hàng trong vận đơn)
 * Đại diện cho một kiện hàng trong vận đơn, có thể chứa một hoặc nhiều order items
 * hoặc được chia tách từ order items
 */
@Entity("order_shipment_items")
@Index(["shipmentId"]) // Index cho query theo shipment
@Index(["orderItemId"]) // Index cho link đến order item gốc
export class OrderShipmentItemEntity extends BaseSnowflakeEntity {
  /**
   * ID của vận đơn
   */
  @Column({ type: "uuid", name: "shipment_id" })
  shipmentId: string;

  @ManyToOne(() => OrderShipmentEntity, (shipment) => shipment.items, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "shipment_id" })
  shipment: OrderShipmentEntity;

  /**
   * ID của order item gốc (nếu có)
   * Nullable vì shipment item có thể độc lập hoặc được tạo từ nhiều order items
   */
  @Column({ type: "uuid", nullable: true, name: "order_item_id" })
  orderItemId?: string | null;

  @ManyToOne(() => OrderItemEntity, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "order_item_id" })
  orderItem?: OrderItemEntity | null;

  /**
   * Tên sản phẩm trong kiện hàng
   */
  @Column({ name: "title" })
  title: string;

  /**
   * Mô tả ngắn (nếu có)
   */
  @Column({ type: "text", nullable: true, name: "subtitle" })
  subtitle?: string;

  /**
   * Số lượng trong kiện hàng này
   */
  @Column({ type: "int", name: "quantity" })
  quantity: number;

  /**
   * Đơn giá (có thể khác với order item nếu có điều chỉnh)
   */
  @Column({ type: "decimal", precision: 15, scale: 2, name: "price" })
  price: number;

  /**
   * Khối lượng (gram)
   */
  @Column({
    type: "decimal",
    precision: 10,
    scale: 2,
    default: 0,
    name: "weight",
  })
  weight: number;

  /**
   * Chiều dài (cm)
   */
  @Column({
    type: "decimal",
    precision: 10,
    scale: 2,
    default: 0,
    name: "length",
  })
  length: number;

  /**
   * Chiều rộng (cm)
   */
  @Column({
    type: "decimal",
    precision: 10,
    scale: 2,
    default: 0,
    name: "width",
  })
  width: number;

  /**
   * Chiều cao (cm)
   */
  @Column({
    type: "decimal",
    precision: 10,
    scale: 2,
    default: 0,
    name: "height",
  })
  height: number;

  /**
   * SKU sản phẩm
   */
  @Column({ nullable: true, name: "sku" })
  sku?: string;

  /**
   * Product ID (nếu có)
   */
  @Column({ nullable: true, name: "product_id" })
  productId?: string;

  /**
   * Variant ID (nếu có)
   */
  @Column({ nullable: true, name: "variant_id" })
  variantId?: string;

  /**
   * Hình ảnh sản phẩm (nếu có)
   */
  @Column({ nullable: true, name: "image_url" })
  imageUrl?: string;
}
