import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { WarehouseEntity } from "./domain/entities/warehouse.entity";
import { InventoryStockEntity } from "./domain/entities/inventory-stock.entity";
import { StockEntryEntity } from "./domain/entities/stock-entry.entity";
import { StockEntryItemEntity } from "./domain/entities/stock-entry-item.entity";
import { OrderEntity } from "src/domains/orders/domain/entities/order.entity";  
import { StockIssueEntity } from "./domain/entities/stock-issue.entity";
import { StockIssueItemEntity } from "./domain/entities/stock-issue-item.entity";
import { WarehouseRepositoryToken, InventoryStockRepositoryToken } from "src/shared/tokens/di.tokens";
import { WarehouseRepository } from "./domain/repositories/warehouse.repository";
import { InventoryStockRepository } from "./domain/repositories/inventory-stock.repository";
import { WarehousesController } from "./interface/controllers/warehouse.controller";
import { StockEntryController } from "./interface/controllers/stock-entry.controller";
import { StockIssueController } from "./interface/controllers/stock-issue.controller";
import { CreateWarehouseUseCase } from "./application/use-cases/create-warehouse.usecase";
import { FindAllWarehousesUseCase } from "./application/use-cases/find-all-warehouses.usecase";
import { FindWarehouseByIdUseCase } from './application/use-cases/find-warehouse-by-id.usecase';
import { UpdateWarehouseUseCase } from './application/use-cases/update-warehouse.usecase';
import { DeleteWarehouseUseCase } from './application/use-cases/delete-warehouse.usecase';
import { GetStocksByWarehouseUseCase } from "./application/use-cases/get-stocks-by-warehouse.usecase";
import { CreateStockEntryUseCase } from "./application/use-cases/create-stock-entry.usecase";
import { FindAllStockEntriesUseCase } from "./application/use-cases/find-all-stock-entries.usecase";
import { CreateStockOutFromShipmentUseCase } from "./application/use-cases/create-stock-out-from-shipment.usecase";
import { GetStockIssuesUseCase } from "./application/use-cases/get-stock-issues.usecase";
@Module({
  imports: [
    TypeOrmModule.forFeature([
      WarehouseEntity, 
      InventoryStockEntity, 
      StockEntryEntity, 
      StockEntryItemEntity,
      StockIssueEntity,     
      StockIssueItemEntity,
      OrderEntity
    ]),
  ],
  controllers: [
    WarehousesController, 
    StockEntryController,
    StockIssueController
  ],
  providers: [
    {
      provide: WarehouseRepositoryToken,
      useClass: WarehouseRepository,
    },
    {
      provide: InventoryStockRepositoryToken,
      useClass: InventoryStockRepository,
    },
    CreateWarehouseUseCase,
    FindAllWarehousesUseCase,
    FindWarehouseByIdUseCase,
    UpdateWarehouseUseCase,
    DeleteWarehouseUseCase,
    GetStocksByWarehouseUseCase,
    CreateStockEntryUseCase,
    FindAllStockEntriesUseCase,
    CreateStockOutFromShipmentUseCase,
    GetStockIssuesUseCase
  ],
  exports: [
    WarehouseRepositoryToken,
    FindAllStockEntriesUseCase,
    CreateStockOutFromShipmentUseCase,
    GetStockIssuesUseCase
  ],
})
export class InventoryModule {}