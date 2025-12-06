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
import { OrderShipmentItemEntity } from "./order-shipment-item.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { ShippingProvider, ShippingMethod, ShipmentStatus } from "src/shared/enums/order.enums";
import { User } from "src/domains/users/entities/user.entity";

/**
 * Entity cho Order Shipment (Vận đơn)
 * Đại diện cho việc đơn hàng đã lên đơn vận chuyển
 */
@Entity("order_shipments")
@Index("idx_order_shipments_order_id", ["orderId"]) // Index cho query theo order
@Index("idx_order_shipments_tracking_number", ["trackingNumber"]) // Index cho tìm kiếm theo mã vận đơn
@Index("idx_order_shipments_status", ["status"]) // Index cho filter theo trạng thái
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
    type: "enum",
    enum: ShipmentStatus,
    default: ShipmentStatus.DRAFT,
    name: "status",
  })
  status: ShipmentStatus;

  /**
   * Thông tin người nhận & địa chỉ giao hàng (JSONB)
   */
  @Column({ type: "jsonb", nullable: true, name: "customer" })
  customer?: {
    name?: string; // Tên người nhận
    phone?: string; // SĐT người nhận
    address?: string; // Địa chỉ chi tiết
    provinceId?: string; // internalId (UUID nội bộ)
    districtId?: string; // internalId (UUID nội bộ)
    wardId?: string; // internalId (UUID nội bộ)
    hamlet?: string; // Thôn/ấp/xóm
    providerProvinceId?: string; // providerAddressId từ address-mapping
    providerDistrictId?: string; // providerAddressId từ address-mapping
    providerWardId?: string; // providerAddressId từ address-mapping
  };

  /**
   * Thông tin lấy hàng (JSONB)
   */
  @Column({ type: "jsonb", nullable: true, name: "pick" })
  pick?: {
    name?: string; // Tên người/địa điểm lấy hàng
    address?: string; // Địa chỉ lấy hàng
    province?: string; // providerAddressId từ address-mapping
    district?: string; // providerAddressId từ address-mapping
    ward?: string; // providerAddressId từ address-mapping
    phone?: string; // SĐT liên hệ
  };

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
   * Metadata bổ sung (JSONB) - Thông tin cấu hình và provider
   */
  @Column({ type: "jsonb", nullable: true, name: "metadata" })
  metadata?: ShipmentMetadata;

  /**
   * USER TRACKING
   */
  @Column({ type: "uuid", nullable: true, name: "created_by" })
  createdBy?: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "created_by" })
  creator?: User;

  /**
   * Quan hệ với lịch sử thay đổi
   */
  @OneToMany(() => OrderShipmentHistoryEntity, (history) => history.shipment, {
    cascade: true,
  })
  history: OrderShipmentHistoryEntity[];

  /**
   * Quan hệ với các kiện hàng trong vận đơn
   */
  @OneToMany(() => OrderShipmentItemEntity, (item) => item.shipment, {
    cascade: true,
  })
  items: OrderShipmentItemEntity[];
}

export interface ShipmentStatusTimeline {
  confirmedAt?: Date;
  shippedAt?: Date;
  deliveredAt?: Date;
  cancelledAt?: Date;
  statusUpdatedAt?: Date;
}

export interface ShipmentMetadata {
  configId?: string; // ID cấu hình tích hợp
  configName?: string; // Tên cấu hình (để hiển thị)
  shopId?: string; // ID shop (GHN, GHTK, etc)
  serviceTypeId?: number; // ID loại dịch vụ
}
