import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { EntityManager, In, Repository } from "typeorm";
import { ProductVariantEntity } from "../entities/product-variant.entity";
import { ProductVariantOptionEntity } from "../entities/product-variant-option.entity";
import {
  IProductVariantRepository,
} from "./product-variant.repository.interface";

@Injectable()
export class ProductVariantRepository implements IProductVariantRepository {
  constructor(
    @InjectRepository(ProductVariantEntity)
    private readonly variantRepo: Repository<ProductVariantEntity>,
    @InjectRepository(ProductVariantOptionEntity)
    private readonly optionRepo: Repository<ProductVariantOptionEntity>,
  ) { }

  async saveVariants(
    variants: ProductVariantEntity[],
    manager: EntityManager,
  ): Promise<ProductVariantEntity[]> {
    const variantRepository = manager.getRepository(ProductVariantEntity);
    return variantRepository.save(variants, { chunk: 200 });
  }

  async saveOptions(
    options: ProductVariantOptionEntity[],
    manager: EntityManager,
  ): Promise<void> {
    if (!options.length) return;
    const optionRepository = manager.getRepository(ProductVariantOptionEntity);
    await optionRepository.save(options, { chunk: 500 });
  }

  async findByProductId(
    productId: string,
    manager?: EntityManager,
  ): Promise<ProductVariantEntity[]> {
    const repo =
      manager?.getRepository(ProductVariantEntity) ?? this.variantRepo;
    return repo.find({
      where: { productId, isArchived: false },
      relations: ["options"],
      order: { createdAt: "DESC" },
    });
  }

  async findById(
    id: string,
    manager?: EntityManager,
  ): Promise<ProductVariantEntity | null> {
    const repo =
      manager?.getRepository(ProductVariantEntity) ?? this.variantRepo;
    return repo.findOne({
      where: { id, isArchived: false },
      relations: ["options"],
    });
  }

  async getExistingHashes(
    productId: string,
    hashes: string[],
    manager?: EntityManager,
  ): Promise<string[]> {
    if (!hashes.length) return [];
    const repo =
      manager?.getRepository(ProductVariantEntity) ?? this.variantRepo;
    const existing = await repo.find({
      select: ["attributeValueHash"],
      where: { productId, attributeValueHash: In(hashes), isArchived: false },
    });
    return existing.map((item) => item.attributeValueHash);
  }
}

