import { EntityManager } from "typeorm";
import { ProductVariantEntity } from "../entities/product-variant.entity";
import { ProductVariantOptionEntity } from "../entities/product-variant-option.entity";

export interface IProductVariantRepository {
  saveVariants(
    variants: ProductVariantEntity[],
    manager: EntityManager,
  ): Promise<ProductVariantEntity[]>;

  saveOptions(
    options: ProductVariantOptionEntity[],
    manager: EntityManager,
  ): Promise<void>;

  findByProductId(
    productId: string,
    manager?: EntityManager,
  ): Promise<ProductVariantEntity[]>;

  findById(
    id: string,
    manager?: EntityManager,
  ): Promise<ProductVariantEntity | null>;

  getExistingHashes(
    productId: string,
    hashes: string[],
    manager?: EntityManager,
  ): Promise<string[]>;
}

