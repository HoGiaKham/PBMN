import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { WarehouseEntity } from "./warehouse.entity";
import { StockEntryStatus } from "../enums/stock-entry-status.enum";
import { StockEntryType } from "../enums/stock-entry-type.enum";
import { StockEntryItemEntity } from "./stock-entry-item.entity";

@Entity("inventory_stock_entries")
export class StockEntryEntity extends BaseSnowflakeEntity {
  @Column({ name: "code", unique: true })
  code: string; // Mã phiếu: PN-2026...

  @Column({ name: "warehouse_id" })
  warehouseId: string;

  @Column({ name: "type", type: "enum", enum: StockEntryType, default: StockEntryType.IMPORT })
  type: StockEntryType;

  @Column({ name: "status", type: "enum", enum: StockEntryStatus, default: StockEntryStatus.COMPLETED })
  status: StockEntryStatus;

  @Column({ name: "note", type: "text", nullable: true })
  note: string;

  @Column({ name: "entry_date", type: "timestamp" })
  entryDate: Date;

  @Column({ name: "total_amount", type: "decimal", precision: 15, scale: 2, default: 0 })
  totalAmount: number;

  @ManyToOne(() => WarehouseEntity)
  @JoinColumn({ name: "warehouse_id" })
  warehouse: WarehouseEntity;

  @OneToMany(() => StockEntryItemEntity, (item) => item.stockEntry, { cascade: true })
  items: StockEntryItemEntity[];
}