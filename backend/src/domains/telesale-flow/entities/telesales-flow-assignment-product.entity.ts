import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { TelesalesFlowAssignmentEntity } from "./telesales-flow-assignment.entity";
import { ProductEntity } from "src/domains/products/domain/entities/product.entity";

@Entity("telesales_flow_assignment_product")
@Index("IDX_telesales_flow_assignment_product_unique", ["flowId", "productId"], {
  unique: true,
})
export class TelesalesFlowAssignmentProductEntity extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "flow_id" })
  flowId: string;

  @Column({ type: "uuid", name: "product_id" })
  productId: string;

  @ManyToOne(
    () => TelesalesFlowAssignmentEntity,
    (flow) => flow.products,
    { onDelete: "CASCADE" },
  )
  @JoinColumn({ name: "flow_id" })
  flow: TelesalesFlowAssignmentEntity;

  @ManyToOne(() => ProductEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "product_id" })
  product: ProductEntity;
}

