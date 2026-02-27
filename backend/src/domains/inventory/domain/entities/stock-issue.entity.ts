import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { WarehouseEntity } from "./warehouse.entity";
import { StockIssueItemEntity } from "./stock-issue-item.entity";
import { OrderEntity } from "src/domains/orders/domain/entities/order.entity"; 
import { User } from "src/domains/users/domain/entities/user.entity";

export enum StockIssueStatus {
  EXPORTED = "EXPORTED", // Đã xuất thành công
  CANCELLED = "CANCELLED" // Đã hủy (trả lại stock)
}

@Entity("inventory_stock_issues")
@Index(["orderId"]) // Index để tìm phiếu theo đơn hàng
@Index(["warehouseId", "issueDate"]) // Index cho báo cáo
export class StockIssueEntity extends BaseSnowflakeEntity {
  @Column({ name: "code", unique: true, length: 50 })
  code: string; // Mã phiếu hiển thị (VD: PX-2026...)

  @Column({ name: "warehouse_id" })
  warehouseId: string;

  @Column({ name: "order_id" })
  orderId: string;

  @Column({ name: "status", type: "enum", enum: StockIssueStatus, default: StockIssueStatus.EXPORTED })
  status: StockIssueStatus;

  @Column({ name: "issue_date", type: "timestamptz", default: () => "CURRENT_TIMESTAMP" })
  issueDate: Date;

  @Column({ name: "note", type: "text", nullable: true })
  note?: string;

  @Column({ name: "created_by_id", nullable: true })
  createdById?: string;

  // --- RELATIONS ---

  @ManyToOne(() => WarehouseEntity)
  @JoinColumn({ name: "warehouse_id" })
  warehouse: WarehouseEntity;

  @ManyToOne(() => OrderEntity)
  @JoinColumn({ name: "order_id" })
  order: OrderEntity;

  @OneToMany(() => StockIssueItemEntity, (item) => item.stockIssue, { cascade: true })
  items: StockIssueItemEntity[];

  @ManyToOne(() => User)
  @JoinColumn({ name: "created_by_id" })
  createdBy?: User;
}