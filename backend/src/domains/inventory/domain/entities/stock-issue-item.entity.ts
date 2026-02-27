import { Column, Entity, JoinColumn, ManyToOne } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { StockIssueEntity } from "./stock-issue.entity";
import { ProductEntity } from "src/domains/products/domain/entities/product.entity"; 

@Entity("inventory_stock_issue_items")
export class StockIssueItemEntity extends BaseSnowflakeEntity {
  @Column({ name: "stock_issue_id" })
  stockIssueId: string;

  @Column({ name: "product_id" })
  productId: string;

  @Column({ name: "quantity", type: "int" })
  quantity: number;

  @ManyToOne(() => StockIssueEntity, (issue) => issue.items, { onDelete: "CASCADE" })
  @JoinColumn({ name: "stock_issue_id" })
  stockIssue: StockIssueEntity;

  @ManyToOne(() => ProductEntity)
  @JoinColumn({ name: "product_id" })
  product: ProductEntity;
}