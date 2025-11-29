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
   * Địa chỉ giao hàng (JSONB - structured address)
   */
  @Column({ type: "jsonb", nullable: true, name: "shipping_address" })
  shippingAddress?: {
    address?: string;
    provinceId?: string;
    districtId?: string;
    wardId?: string;
    country?: string;
    recipientName?: string;
    recipientPhone?: string;
  };

  /**
   * Map address (JSONB) - Địa chỉ đã map từ shipping address
   * Dùng để lưu thông tin địa chỉ đã được map/validate từ shipping provider
   */
  @Column({ type: "jsonb", nullable: true, name: "map_address" })
  mapAddress?: {
    address?: string;
    provinceId?: string;
    districtId?: string;
    wardId?: string;
    country?: string;
    formattedAddress?: string; // Địa chỉ đã format đầy đủ
    coordinates?: {
      lat?: number;
      lng?: number;
    };
  };

  /**
   * Nơi lấy hàng (JSONB) - Địa chỉ kho/điểm lấy hàng
   */
  @Column({ type: "jsonb", nullable: true, name: "pickup_location" })
  pickupLocation?: {
    name?: string; // Tên kho/điểm lấy hàng
    address?: string;
    provinceId?: string;
    districtId?: string;
    wardId?: string;
    country?: string;
    contactName?: string;
    contactPhone?: string;
    coordinates?: {
      lat?: number;
      lng?: number;
    };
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
   * Lý do hủy (nếu có)
   */
  @Column({ type: "text", nullable: true, name: "cancel_reason" })
  cancelReason?: string;

  /**
   * Nhật ký thay đổi trạng thái
   */
  @Column({ type: "jsonb", nullable: true, name: "status_timeline" })
  statusTimeline?: ShipmentStatusTimeline;

  /**
   * Thông tin bổ sung (JSONB)
   */
  @Column({ type: "jsonb", nullable: true, name: "metadata" })
  metadata?: Record<string, any>;

  /**
   * Quan hệ với lịch sử thay đổi
   */
  @OneToMany(() => OrderShipmentHistoryEntity, (history) => history.shipment, {
    cascade: true,
  })
  history: OrderShipmentHistoryEntity[];
}

export interface ShipmentStatusTimeline {
  confirmedAt?: Date;
  shippedAt?: Date;
  deliveredAt?: Date;
  cancelledAt?: Date;
  statusUpdatedAt?: Date;
}
