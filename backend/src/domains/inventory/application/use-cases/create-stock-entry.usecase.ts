import { Injectable, BadRequestException } from "@nestjs/common";
import { DataSource } from "typeorm";
import { CreateStockEntryDto } from "../dto/create-stock-entry.dto";
import { StockEntryEntity } from "../../domain/entities/stock-entry.entity";
import { StockEntryItemEntity } from "../../domain/entities/stock-entry-item.entity";
import { InventoryStockEntity } from "../../domain/entities/inventory-stock.entity";
import { StockEntryStatus } from "../../domain/enums/stock-entry-status.enum";

@Injectable()
export class CreateStockEntryUseCase {
  constructor(private readonly dataSource: DataSource) {}

  async execute(dto: CreateStockEntryDto) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 1. Tính tổng tiền phiếu
      const totalAmount = dto.items.reduce((sum, item) => sum + (item.quantity * item.price), 0);

      // 2. Tạo Header Phiếu
      const entryRepo = queryRunner.manager.getRepository(StockEntryEntity);
      const entry = entryRepo.create({
        code: `PN-${Date.now()}`, // Tạo mã tự động đơn giản
        warehouseId: dto.warehouseId,
        type: dto.type,
        status: StockEntryStatus.COMPLETED, // Mặc định HOÀN THÀNH như bạn yêu cầu
        note: dto.note,
        entryDate: new Date(),
        totalAmount: totalAmount,
      });
      const savedEntry = await entryRepo.save(entry);

      // 3. Xử lý từng dòng sản phẩm & Cập nhật kho
      const itemRepo = queryRunner.manager.getRepository(StockEntryItemEntity);
      const stockRepo = queryRunner.manager.getRepository(InventoryStockEntity);

      for (const itemDto of dto.items) {
        // 3a. Lưu dòng chi tiết phiếu
        const item = itemRepo.create({
          stockEntryId: savedEntry.id,
          productId: itemDto.productId,
          quantity: itemDto.quantity,
          price: itemDto.price,
        });
        await itemRepo.save(item);

        // 3b. CẬP NHẬT TỒN KHO (Logic quan trọng)
        // Tìm xem sản phẩm này đã có trong kho chưa
        let stock = await stockRepo.findOne({
          where: { warehouseId: dto.warehouseId, productId: itemDto.productId },
        });

        if (!stock) {
          // Chưa có -> Tạo mới dòng tồn kho
          stock = stockRepo.create({
            warehouseId: dto.warehouseId,
            productId: itemDto.productId,
            quantity: 0,
          });
        }
        
        // Cộng dồn số lượng
        stock.quantity = Number(stock.quantity) + Number(itemDto.quantity);
        await stockRepo.save(stock);
      }

      // Lưu thành công -> Commit transaction
      await queryRunner.commitTransaction();
      return savedEntry;

    } catch (error) {
      // Có lỗi -> Rollback toàn bộ
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}