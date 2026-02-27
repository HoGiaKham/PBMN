import { Inject, Injectable } from "@nestjs/common";
import { InventoryStockRepositoryToken } from "src/shared/tokens/di.tokens";
import { IInventoryStockRepository } from "../../domain/repositories/inventory-stock.repository.interface";

@Injectable()
export class GetStocksByWarehouseUseCase {
  constructor(
    @Inject(InventoryStockRepositoryToken)
    private readonly stockRepository: IInventoryStockRepository
  ) {}

  async execute(warehouseId: string) {
    const stocks = await this.stockRepository.findByWarehouseId(warehouseId);
    
    // Map dữ liệu cho gọn nếu cần, hoặc trả về nguyên cục entity
    return {
        data: stocks,
        total: stocks.length
    };
  }
}