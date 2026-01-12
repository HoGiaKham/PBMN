import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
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
      where: { mainProductId },
      relations: ["accessoryProduct", "accessoryProduct.category"],
      order: { createdAt: "ASC" },
    });
  }

  async findById(id: string): Promise<ProductAccessoryEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ["mainProduct", "accessoryProduct", "accessoryProduct.category"],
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
      relations: ["mainProduct", "accessoryProduct", "accessoryProduct.category"],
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
    await this.repository.delete({ mainProductId });
  }

  async exists(
    mainProductId: string,
    accessoryProductId: string,
  ): Promise<boolean> {
    const count = await this.repository.count({
      where: {
        mainProductId,
        accessoryProductId,
      },
    });
    return count > 0;
  }
}
