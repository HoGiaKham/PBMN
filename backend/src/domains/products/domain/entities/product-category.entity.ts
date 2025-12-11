import { Column, Entity, Index, OneToMany } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { ProductEntity } from "./product.entity";

/**
 * Entity cho ProductCategory (Danh mục sản phẩm)
 */
@Entity("product_category")
@Index("idx_product_category_name", ["name"], { unique: true })
export class ProductCategoryEntity extends BaseSnowflakeEntity {
  @Column({ name: "name" })
  name: string;

  @Column({ type: "text", nullable: true, name: "description" })
  description?: string;

  @OneToMany(() => ProductEntity, (product) => product.category)
  products?: ProductEntity[];
}

