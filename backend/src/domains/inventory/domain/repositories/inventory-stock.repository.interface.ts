import { InventoryStockEntity } from "../entities/inventory-stock.entity";

export interface IInventoryStockRepository {
  findByWarehouseId(warehouseId: string): Promise<InventoryStockEntity[]>;
  
  create(data: Partial<InventoryStockEntity>): Promise<InventoryStockEntity>;
  updateQuantity(id: string, quantity: number): Promise<void>;
}