import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { WarehouseEntity } from "./warehouse.entity";
import { ProductEntity } from "../../../products/domain/entities/product.entity"; 

@Entity("inventory_stocks")
@Index(["warehouseId", "productId"], { unique: true }) // Đảm bảo 1 SP không bị trùng dòng trong 1 kho
export class InventoryStockEntity extends BaseSnowflakeEntity {
  @Column({ name: "warehouse_id" })
  warehouseId: string;

  @Column({ name: "product_id" })
  productId: string;

  @Column({ name: "quantity", type: "int", default: 0 })
  quantity: number;

  // --- RELATIONSHIPS ---
  
  // Link tới Kho
  @ManyToOne(() => WarehouseEntity, (warehouse) => warehouse.stocks, { onDelete: "CASCADE" })
  @JoinColumn({ name: "warehouse_id" })
  warehouse: WarehouseEntity;

  // Link tới Sản phẩm (Để lấy tên, mã SP hiển thị ra FE)
  @ManyToOne(() => ProductEntity)
  @JoinColumn({ name: "product_id" })
  product: ProductEntity;
}