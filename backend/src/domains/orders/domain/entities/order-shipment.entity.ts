import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  Index,
} from "typeorm";
import { OrderEntity } from "./order.entity";
import { OrderShipmentHistoryEntity } from "./order-shipment-history.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { ShippingProvider, ShippingMethod } from "src/shared/enums/order.enums";

/**
 * Entity cho Order Shipment (Vận đơn)
 * Đại diện cho việc đơn hàng đã lên đơn vận chuyển
 */
@Entity("order_shipments")
@Index(["orderId"]) // Index cho query theo order
@Index(["trackingNumber"]) // Index cho tìm kiếm theo mã vận đơn
@Index(["status"]) // Index cho filter theo trạng thái
export class OrderShipmentEntity extends BaseSnowflakeEntity {
  /**
   * ID của đơn hàng
   */
  @Column({ type: "uuid", name: "order_id" })
  orderId: string;

  @ManyToOne(() => OrderEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "order_id" })
  order: OrderEntity;

  /**
   * Mã vận đơn (tracking number)
   */
  @Column({ name: "tracking_number" })
  trackingNumber: string;

  /**
   * Nhà vận chuyển
   */
  @Column({
    type: "enum",
    enum: ShippingProvider,
    nullable: true,
    name: "shipping_provider",
  })
  shippingProvider?: ShippingProvider;

  /**
   * Phương thức vận chuyển
   */
  @Column({
    type: "enum",
    enum: ShippingMethod,
    default: ShippingMethod.STANDARD,
    name: "shipping_method",
  })
  shippingMethod: ShippingMethod;

  /**
   * Trạng thái vận đơn
   */
  @Column({
    type: "varchar",
    length: 50,
    default: "pending",
    name: "status",
  })
  status: string; // pending, in_transit, delivered, returned, cancelled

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
    recipientName?: string;
    recipientPhone?: string;
  };

  /**
   * Ngày dự kiến giao hàng
   */
  @Column({
    type: "timestamptz",
    nullable: true,
    name: "estimated_delivery_date",
  })
  estimatedDeliveryDate?: Date;

  /**
   * Ngày giao hàng thực tế
   */
  @Column({ type: "timestamptz", nullable: true, name: "actual_delivery_date" })
  actualDeliveryDate?: Date;

  /**
   * Ngày tạo vận đơn
   */
  @Column({ type: "timestamptz", nullable: true, name: "shipped_at" })
  shippedAt?: Date;

  /**
   * Ghi chú
   */
  @Column({ type: "text", nullable: true, name: "notes" })
  notes?: string;

  /**
   * Thông tin bổ sung (JSON)
   */
  @Column({ type: "json", nullable: true, name: "metadata" })
  metadata?: Record<string, any>;

  /**
   * Quan hệ với lịch sử thay đổi
   */
  @OneToMany(() => OrderShipmentHistoryEntity, (history) => history.shipment, {
    cascade: true,
  })
  history: OrderShipmentHistoryEntity[];
}
