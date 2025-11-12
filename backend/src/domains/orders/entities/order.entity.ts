import { User } from "src/domains/users/entities/user.entity";
import { CustomerEntity } from "src/domains/customers/entities/customer.entity";
import {
  OrderType,
  OrderStatus,
  PaymentStatus,
  PaymentMethod,
  ShippingMethod,
  ShippingProvider,
} from "src/shared/enums/order.enums";
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  Index,
} from "typeorm";
import { OrderItemEntity } from "./order-item.entity";

/**
 * Entity cho Order (Đơn hàng)
 * Refactored version - Tối ưu performance và mở rộng
 */
@Entity("orders")
@Index(["conversationId", "orderType"]) // Index cho query performance
@Index(["customerId"]) // Index cho customer lookup
@Index(["orderStatus", "createdAt"]) // Index cho filtering
export class OrderEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "int", generated: "increment", unique: true })
  orderNumber: number; // Số thứ tự tăng dần hiển thị trên UI

  // ============ SOURCE INFORMATION ============
  /**
   * Loại đơn hàng (inbox, facebook, website, etc.)
   */
  @Column({
    type: "enum",
    enum: OrderType,
    default: OrderType.INBOX,
  })
  orderType: OrderType;

  /**
   * ID của conversation (nếu từ inbox)
   * Nullable vì có thể tạo từ nguồn khác
   */
  @Column({ nullable: true })
  @Index()
  conversationId?: string;

  /**
   * Source platform ID (Facebook PSID, Zalo ID, etc.)
   */
  @Column({ nullable: true })
  sourcePlatformId?: string;

  /**
   * External order ID (nếu sync từ hệ thống khác)
   */
  @Column({ nullable: true })
  externalOrderId?: string;

  /**
   * Channel ID (kênh/trang nơi đơn hàng được tạo)
   */
  @Column({ nullable: true })
  @Index()
  channelId?: number;

  // ============ CUSTOMER INFORMATION ============
  @Column({ type: "uuid" })
  customerId: string;

  @ManyToOne(() => CustomerEntity, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "customerId" })
  customer: CustomerEntity;

  // ============ ORDER STATUS ============
  @Column({
    type: "enum",
    enum: OrderStatus,
    default: OrderStatus.NEW,
  })
  orderStatus: OrderStatus;

  // ============ ORDER ITEMS ============
  @OneToMany(() => OrderItemEntity, (item) => item.order, { cascade: true })
  items: OrderItemEntity[];

  // ============ PRICING ============
  /**
   * Tổng tiền sản phẩm (sum of items total)
   */
  @Column({ type: "decimal", precision: 15, scale: 2, default: 0 })
  subtotal: number;

  /**
   * Giảm giá
   */
  @Column({ type: "decimal", precision: 15, scale: 2, default: 0 })
  discount: number;

  /**
   * Phí vận chuyển
   */
  @Column({ type: "decimal", precision: 15, scale: 2, default: 0 })
  shippingFee: number;

  /**
   * Thuế (nếu có)
   */
  @Column({ type: "decimal", precision: 15, scale: 2, default: 0 })
  tax: number;

  /**
   * Tổng tiền cuối cùng (subtotal - discount + shippingFee + tax)
   */
  @Column({ type: "decimal", precision: 15, scale: 2, default: 0 })
  totalAmount: number;

  // ============ PAYMENT INFORMATION ============
  @Column({
    type: "enum",
    enum: PaymentStatus,
    default: PaymentStatus.UNPAID,
  })
  paymentStatus: PaymentStatus;

  @Column({
    type: "enum",
    enum: PaymentMethod,
    default: PaymentMethod.COD,
  })
  paymentMethod: PaymentMethod;

  @Column({ type: "decimal", precision: 15, scale: 2, default: 0 })
  paidAmount: number;

  @Column({ type: "timestamptz", nullable: true })
  paidAt?: Date;

  // ============ SHIPPING INFORMATION ============
  /**
   * Địa chỉ giao hàng (JSON)
   */
  @Column({ type: "json", nullable: true })
  shippingAddress?: {
    street1?: string;
    street2?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  };

  @Column({
    type: "enum",
    enum: ShippingMethod,
    default: ShippingMethod.STANDARD,
  })
  shippingMethod: ShippingMethod;

  @Column({
    type: "enum",
    enum: ShippingProvider,
    nullable: true,
  })
  shippingProvider?: ShippingProvider;

  @Column({ nullable: true })
  trackingNumber?: string;

  @Column({ type: "timestamptz", nullable: true })
  estimatedDeliveryDate?: Date;

  @Column({ type: "timestamptz", nullable: true })
  actualDeliveryDate?: Date;

  // ============ NOTES ============
  @Column({ type: "text", nullable: true })
  notes?: string; // Ghi chú nội bộ

  @Column({ type: "text", nullable: true })
  customerNote?: string; // Ghi chú từ khách hàng

  @Column({ type: "text", nullable: true })
  cancelReason?: string; // Lý do hủy

  // ============ TIMESTAMPS ============
  @Column({ type: "timestamptz", nullable: true })
  confirmedAt?: Date;

  @Column({ type: "timestamptz", nullable: true })
  shippedAt?: Date;

  @Column({ type: "timestamptz", nullable: true })
  deliveredAt?: Date;

  @Column({ type: "timestamptz", nullable: true })
  cancelledAt?: Date;

  @Column({ type: "timestamptz", nullable: true })
  statusUpdatedAt?: Date; // Thời gian trạng thái đơn hàng thay đổi lần cuối

  // ============ USER TRACKING ============
  @Column({ nullable: true })
  createdBy?: number;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "createdBy" })
  creator?: User;

  @Column({ nullable: true })
  updatedBy?: number;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "updatedBy" })
  updater?: User;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
