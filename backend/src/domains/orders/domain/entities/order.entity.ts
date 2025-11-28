import { CustomerEntity } from "src/domains/customers/entities/customer.entity";
import { User } from "src/domains/users/entities/user.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import {
  OrderStatus,
  OrderType,
  PaymentMethod,
  PaymentStatus,
} from "src/shared/enums/order.enums";
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from "typeorm";
import { OrderItemEntity } from "./order-item.entity";
import { OrderShipmentEntity } from "./order-shipment.entity";

/**
 * Entity cho Order (Đơn hàng)
 * Refactored version - Tối ưu performance và mở rộng
 */
@Entity("orders")
@Index(["conversationId", "orderType"]) // Index cho query performance
@Index(["customerId"]) // Index cho customer lookup
@Index(["orderStatus", "createdAt"]) // Index cho filtering
@Index("idx_orders_conversation_id", ["conversationId"])
@Index("idx_orders_channel_id", ["channelId"])
export class OrderEntity extends BaseSnowflakeEntity {
  @Column({
    type: "int",
    generated: "increment",
    unique: true,
    name: "order_number",
  })
  orderNumber: number; // Số thứ tự tăng dần hiển thị trên UI

  // ============ SOURCE INFORMATION ============
  /**
   * Loại đơn hàng (inbox, facebook, website, etc.)
   */
  @Column({
    type: "enum",
    enum: OrderType,
    default: OrderType.INBOX,
    name: "order_type",
  })
  orderType: OrderType;

  /**
   * ID của conversation (nếu từ inbox)
   * Nullable vì có thể tạo từ nguồn khác
   */
  @Column({ nullable: true, name: "conversation_id" })
  conversationId?: string;

  /**
   * Source platform ID (Facebook PSID, Zalo ID, etc.)
   */
  @Column({ nullable: true, name: "source_platform_id" })
  sourcePlatformId?: string;

  /**
   * External order ID (nếu sync từ hệ thống khác)
   */
  @Column({ nullable: true, name: "external_order_id" })
  externalOrderId?: string;

  /**
   * Channel ID (kênh/trang nơi đơn hàng được tạo)
   */
  @Column({ type: "uuid", nullable: true, name: "channel_id" })
  channelId?: string | null;

  // ============ CUSTOMER INFORMATION ============
  @Column({ type: "uuid", nullable: true, name: "customer_id" })
  customerId: string | null;

  @ManyToOne(() => CustomerEntity, { nullable: true, onDelete: "RESTRICT" })
  @JoinColumn({ name: "customer_id" })
  customer: CustomerEntity | null;

  /**
   * Số điện thoại của khách hàng tại thời điểm tạo đơn
   * Lưu riêng để không phụ thuộc hoàn toàn vào customer data
   */
  @Column({ nullable: true, name: "customer_phone" })
  customerPhone?: string;

  // ============ ORDER STATUS ============
  @Column({
    type: "enum",
    enum: OrderStatus,
    default: OrderStatus.NEW,
    name: "order_status",
  })
  orderStatus: OrderStatus;

  // ============ ORDER ITEMS ============
  @OneToMany(() => OrderItemEntity, (item) => item.order, { cascade: true })
  items: OrderItemEntity[];

  // ============ ORDER SHIPMENTS ============
  @OneToMany(() => OrderShipmentEntity, (shipment) => shipment.order, {
    cascade: true,
  })
  shipments: OrderShipmentEntity[];

  // ============ PRICING ============
  /**
   * Tổng tiền sản phẩm (sum of items total)
   */
  @Column({
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
    name: "subtotal",
  })
  subtotal: number;

  /**
   * Giảm giá
   */
  @Column({
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
    name: "discount",
  })
  discount: number;

  /**
   * Phí vận chuyển
   */
  @Column({
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
    name: "shipping_fee",
  })
  shippingFee: number;

  /**
   * Thuế (nếu có)
   */
  @Column({
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
    name: "tax",
  })
  tax: number;

  /**
   * Tổng tiền cuối cùng (subtotal - discount + shippingFee + tax)
   */
  @Column({
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
    name: "total_amount",
  })
  totalAmount: number;

  // ============ PAYMENT INFORMATION ============
  @Column({
    type: "enum",
    enum: PaymentStatus,
    default: PaymentStatus.UNPAID,
    nullable: true,
    name: "payment_status",
  })
  paymentStatus?: PaymentStatus;

  @Column({
    type: "enum",
    enum: PaymentMethod,
    default: PaymentMethod.COD,
    nullable: true,
    name: "payment_method",
  })
  paymentMethod?: PaymentMethod;

  @Column({
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
    name: "paid_amount",
    nullable: true,
  })
  paidAmount?: number;

  @Column({ type: "timestamptz", nullable: true, name: "paid_at" })
  paidAt?: Date;

  // ============ SHIPPING INFORMATION ============
  /**
   * Địa chỉ giao hàng (JSON)
   */
  @Column({ type: "json", nullable: true, name: "shipping_address" })
  shippingAddress?: {
    address?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  };

  @Column({
    type: "timestamptz",
    nullable: true,
    name: "estimated_delivery_date",
  })
  estimatedDeliveryDate?: Date;

  @Column({ type: "timestamptz", nullable: true, name: "actual_delivery_date" })
  actualDeliveryDate?: Date;

  // ============ NOTES ============
  @Column({ type: "text", nullable: true, name: "notes" })
  notes?: string; // Ghi chú nội bộ

  @Column({ type: "text", nullable: true, name: "customer_note" })
  customerNote?: string; // Ghi chú từ khách hàng

  @Column({ type: "text", nullable: true, name: "cancel_reason" })
  cancelReason?: string; // Lý do hủy

  // ============ TIMESTAMPS ============
  @Column({ type: "timestamptz", nullable: true, name: "confirmed_at" })
  confirmedAt?: Date;

  @Column({ type: "timestamptz", nullable: true, name: "shipped_at" })
  shippedAt?: Date;

  @Column({ type: "timestamptz", nullable: true, name: "delivered_at" })
  deliveredAt?: Date;

  @Column({ type: "timestamptz", nullable: true, name: "cancelled_at" })
  cancelledAt?: Date;

  @Column({ type: "timestamptz", nullable: true, name: "status_updated_at" })
  statusUpdatedAt?: Date; // Thời gian trạng thái đơn hàng thay đổi lần cuối

  // ============ USER TRACKING ============
  @Column({ type: "uuid", nullable: true, name: "created_by" })
  createdBy?: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "created_by" })
  creator?: User;

  @Column({ type: "uuid", nullable: true, name: "updated_by" })
  updatedBy?: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "updated_by" })
  updater?: User;

  @Column({ type: "jsonb", nullable: true, name: "import_metadata" })
  importMetadata?: Record<string, any> | null;
}
