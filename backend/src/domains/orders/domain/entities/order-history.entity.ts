import { Column, Entity, JoinColumn, ManyToOne, Index } from "typeorm";
import { OrderEntity } from "./order.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { ShipmentHistorySource, OrderHistoryAction } from "src/shared/enums/order.enums";
import { User } from "src/domains/users/domain/entities/user.entity";

/**
 * Entity cho Order History (Lịch sử thay đổi đơn hàng)
 * Tracking mọi thay đổi của order
 */
@Entity("order_history")
@Index(["orderId"]) // Index cho query theo order
@Index(["createdAt"]) // Index cho sắp xếp theo thời gian
@Index(["action"]) // Index cho filter theo hành động
export class OrderHistoryEntity extends BaseSnowflakeEntity {
  /**
   * ID của order
   */
  @Column({ type: "uuid", name: "order_id" })
  orderId: string;

  @ManyToOne(() => OrderEntity, (order) => order.history, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "order_id" })
  order: OrderEntity;

  /**
   * Hành động/thay đổi (created, updated, status_changed)
   */
  @Column({
    type: "enum",
    enum: OrderHistoryAction,
    name: "action",
    nullable: true,
  })
  action?: OrderHistoryAction;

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
  changer?: User | null;
}
