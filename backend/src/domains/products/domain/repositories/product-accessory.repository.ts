import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { IsNull, Repository } from "typeorm";
import { ProductAccessoryEntity } from "../entities/product-accessory.entity";
import { IProductAccessoryRepository } from "./product-accessory.repository.interface";

@Injectable()
export class ProductAccessoryRepository implements IProductAccessoryRepository {
  constructor(
    @InjectRepository(ProductAccessoryEntity)
    private readonly repository: Repository<ProductAccessoryEntity>,
  ) {}

  async findByMainProductId(
    mainProductId: string,
  ): Promise<ProductAccessoryEntity[]> {
    return this.repository.find({
      where: { mainProductId, mainVariantId: IsNull() },
      relations: [
        "mainVariant",
        "accessoryProduct",
        "accessoryProduct.category",
        "accessoryVariant",
      ],
      order: { createdAt: "ASC" },
    });
  }

  async findByMainVariantId(
    mainVariantId: string,
  ): Promise<ProductAccessoryEntity[]> {
    return this.repository.find({
      where: { mainVariantId },
      relations: [
        "mainVariant",
        "accessoryProduct",
        "accessoryProduct.category",
        "accessoryVariant",
      ],
      order: { createdAt: "ASC" },
    });
  }

  async findById(id: string): Promise<ProductAccessoryEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: [
        "mainProduct",
        "mainVariant",
        "accessoryProduct",
        "accessoryProduct.category",
        "accessoryVariant",
      ],
    });
  }

  async create(
    data: Partial<ProductAccessoryEntity>,
  ): Promise<ProductAccessoryEntity> {
    const accessory = this.repository.create(data);
    return this.repository.save(accessory);
  }

  async update(
    id: string,
    data: Partial<ProductAccessoryEntity>,
  ): Promise<ProductAccessoryEntity> {
    await this.repository.update(id, data);
    const accessory = await this.repository.findOne({
      where: { id },
      relations: [
        "mainProduct",
        "mainVariant",
        "accessoryProduct",
        "accessoryProduct.category",
        "accessoryVariant",
      ],
    });
    if (!accessory) {
      throw new Error(`ProductAccessory with id ${id} not found`);
    }
    return accessory;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async deleteByMainProductId(mainProductId: string): Promise<void> {
    await this.repository.delete({ mainProductId, mainVariantId: IsNull() });
  }

  async deleteByMainVariantId(mainVariantId: string): Promise<void> {
    await this.repository.delete({ mainVariantId });
  }

  async exists(
    mainProductId: string,
    accessoryProductId: string,
    mainVariantId?: string | null,
    accessoryVariantId?: string | null,
  ): Promise<boolean> {
    const where: any = {
      mainProductId,
      accessoryProductId,
    };
    if (mainVariantId !== undefined && mainVariantId !== null) {
      where.mainVariantId = mainVariantId;
    } else {
      where.mainVariantId = IsNull();
    }
    if (accessoryVariantId !== undefined && accessoryVariantId !== null) {
      where.accessoryVariantId = accessoryVariantId;
    } else {
      where.accessoryVariantId = IsNull();
    }
    const count = await this.repository.count({ where });
    return count > 0;
  }
}
