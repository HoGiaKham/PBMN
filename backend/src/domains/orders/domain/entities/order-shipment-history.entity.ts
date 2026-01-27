import { Column, Entity, JoinColumn, ManyToOne, Index } from "typeorm";
import { OrderShipmentEntity } from "./order-shipment.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { ShipmentHistorySource } from "src/shared/enums/order.enums";
import { User } from "src/domains/users/domain/entities/user.entity";

/**
 * Entity cho Order Shipment History (Lịch sử thay đổi vận đơn)
 * Tracking mọi thay đổi của shipment
 */
@Entity("order_shipment_history")
@Index(["shipmentId"]) // Index cho query theo shipment
@Index(["createdAt"]) // Index cho sắp xếp theo thời gian
@Index(["action"]) // Index cho filter theo hành động
export class OrderShipmentHistoryEntity extends BaseSnowflakeEntity {
  /**
   * ID của shipment
   */
  @Column({ type: "uuid", name: "shipment_id" })
  shipmentId: string;

  @ManyToOne(() => OrderShipmentEntity, (shipment) => shipment.history, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "shipment_id" })
  shipment: OrderShipmentEntity;

  /**
   * Hành động/thay đổi (created, status_changed, tracking_updated, etc.)
   */
  @Column({ type: "varchar", length: 100, name: "action" })
  action: string;

  /**
   * Trạng thái cũ (nếu có)
   */
  @Column({ type: "varchar", length: 50, nullable: true, name: "old_status" })
  oldStatus?: string;

  /**
   * Trạng thái mới (nếu có)
   */
  @Column({ type: "varchar", length: 50, nullable: true, name: "new_status" })
  newStatus?: string;

  /**
   * Mô tả thay đổi
   */
  @Column({ type: "text", nullable: true, name: "description" })
  description?: string;

  /**
   * Dữ liệu thay đổi chi tiết (JSON)
   */
  @Column({ type: "json", nullable: true, name: "changes" })
  changes?: Record<string, any>;

  /**
   * Nguồn thay đổi (internal: từ user call API, system: hệ thống tự động, webhook: từ webhook)
   */
  @Column({
    type: "enum",
    enum: ShipmentHistorySource,
    nullable: true,
    name: "source",
  })
  source?: ShipmentHistorySource;

  /**
   * ID người dùng thực hiện thay đổi (nếu có)
   */
  @Column({ type: "uuid", nullable: true, name: "changed_by" })
  changedBy?: string;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "changed_by" })
  changedByUser?: User | null;
}
