import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { IInventoryStockRepository } from "../../domain/repositories/inventory-stock.repository.interface";
import { InventoryStockEntity } from "../../domain/entities/inventory-stock.entity";

@Injectable()
export class InventoryStockRepository implements IInventoryStockRepository {
  constructor(
    @InjectRepository(InventoryStockEntity)
    private readonly repository: Repository<InventoryStockEntity>
  ) {}

  async findByWarehouseId(warehouseId: string): Promise<InventoryStockEntity[]> {
    return await this.repository.find({
      where: { warehouseId },
      relations: ["product"], // Quan trọng: Join bảng Product để lấy tên, mã SP
      order: {
        createdAt: "DESC",
      },
    });
  }

  async create(data: Partial<InventoryStockEntity>): Promise<InventoryStockEntity> {
    return await this.repository.save(this.repository.create(data));
  }

  async updateQuantity(id: string, quantity: number): Promise<void> {
    await this.repository.update(id, { quantity });
  }
}