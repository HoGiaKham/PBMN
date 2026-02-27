import { Column, Entity, Index, OneToMany } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { WarehouseStatus } from "../enums/warehouse-status.enum";
import { InventoryStockEntity } from "./inventory-stock.entity";

@Entity("warehouses")
@Index("idx_warehouse_code", ["code"], { unique: true })
@Index("idx_warehouse_status", ["status"])
@Index("idx_warehouse_search", ["name", "code"]) 
export class WarehouseEntity extends BaseSnowflakeEntity {
  @Column({ name: "code", length: 50 })
  code: string;

  @Column({ name: "name", length: 255 })
  name: string;

  @Column({ name: "address", type: "text" })
  address: string;

  @Column({ name: "phone_number", length: 20, nullable: true })
  phoneNumber?: string;

  @Column({
    type: "enum",
    enum: WarehouseStatus,
    default: WarehouseStatus.ACTIVE,
    name: "status",
  })
  status: WarehouseStatus;

  @OneToMany(() => InventoryStockEntity, (stock) => stock.warehouse)
  stocks: InventoryStockEntity[];
}
