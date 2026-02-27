import { Column, Entity, JoinColumn, ManyToOne } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { StockEntryEntity } from "./stock-entry.entity";
import { ProductEntity } from "../../../products/domain/entities/product.entity";

@Entity("inventory_stock_entry_items")
export class StockEntryItemEntity extends BaseSnowflakeEntity {
  @Column({ name: "stock_entry_id" })
  stockEntryId: string;

  @Column({ name: "product_id" })
  productId: string;

  @Column({ name: "quantity", type: "int" })
  quantity: number;

  @Column({ name: "price", type: "decimal", precision: 15, scale: 2, default: 0 })
  price: number;

  @ManyToOne(() => StockEntryEntity, (entry) => entry.items, { onDelete: "CASCADE" })
  @JoinColumn({ name: "stock_entry_id" })
  stockEntry: StockEntryEntity;

  @ManyToOne(() => ProductEntity)
  @JoinColumn({ name: "product_id" })
  product: ProductEntity;
}