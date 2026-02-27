import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { DataSource } from "typeorm";
import { InventoryStockEntity } from "../../domain/entities/inventory-stock.entity";
import { StockIssueEntity, StockIssueStatus } from "../../domain/entities/stock-issue.entity";
import { StockIssueItemEntity } from "../../domain/entities/stock-issue-item.entity";
import { OrderEntity } from "src/domains/orders/domain/entities/order.entity"; 

// Interface input data (DTO)
export interface StockOutShipmentData {
  orderId: string;       // ID đơn hàng (để link Foreign Key)
  warehouseId: string;   // Kho xuất
  createdById?: string;  // User thao tác
  note?: string;         // Ghi chú thêm
}

@Injectable()
export class CreateStockOutFromShipmentUseCase {
  constructor(private readonly dataSource: DataSource) {}

  async execute(data: StockOutShipmentData) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 1. Kiểm tra đơn hàng có tồn tại và có item không
      // (Load items từ Order để đảm bảo chính xác những gì khách đặt)
      const order = await queryRunner.manager.findOne(OrderEntity, {
        where: { id: data.orderId },
        relations: ["items"], 
      });

      if (!order) {
        throw new NotFoundException(`Order ${data.orderId} not found`);
      }

      // 2. Check trùng (Idempotency) dựa trên OrderId
      // Logic: 1 Đơn hàng chỉ có 1 phiếu xuất (hoặc logic partial shipment sau này)
      const existingIssue = await queryRunner.manager.findOne(StockIssueEntity, {
        where: { orderId: data.orderId, status: StockIssueStatus.EXPORTED }
      });

      if (existingIssue) {
        await queryRunner.release();
        return existingIssue; // Đã xuất rồi thì trả về phiếu cũ, không báo lỗi
      }

      // 3. Tạo Header Phiếu Xuất (Stock Issue)
      // Lưu ý: ID sẽ tự sinh do BaseSnowflakeEntity
      const issueRepo = queryRunner.manager.getRepository(StockIssueEntity);
      const newIssue = new StockIssueEntity();
      
      newIssue.code = await this.generateCode(queryRunner);
      newIssue.warehouseId = data.warehouseId;
      newIssue.orderId = data.orderId;
      newIssue.status = StockIssueStatus.EXPORTED;
      newIssue.issueDate = new Date();
      newIssue.note = data.note || `Auto-export for Order #${order.orderNumber}`;
      newIssue.createdById = data.createdById;

      // 4. Xử lý Chi tiết & TRỪ KHO (Core Logic)
      const stockRepo = queryRunner.manager.getRepository(InventoryStockEntity);
      const issueItems: StockIssueItemEntity[] = [];

      // Loop qua từng item trong ORDER để trừ kho
      for (const orderItem of order.items) {
        const productId = (orderItem as any).productId || orderItem.product?.id; // Lấy ProductID
        const quantity = orderItem.quantity;

        // Skip nếu số lượng = 0
        if (!quantity || quantity <= 0) continue;
        if (!productId) continue;

        // --- LOCK KHO ---
        const stock = await stockRepo.findOne({
          where: { warehouseId: data.warehouseId, productId: productId },
          lock: { mode: "pessimistic_write" } // Khóa dòng này lại
        });

        // Validate tồn kho
        if (!stock) {
          throw new BadRequestException(`Sản phẩm ${productId} chưa có trong kho này!`);
        }

        const currentQty = Number(stock.quantity); // Parse Int cho chắc
        const requestQty = Number(quantity);

        if (currentQty < requestQty) {
           throw new BadRequestException(
             `Sản phẩm ${productId} không đủ tồn kho! (Tồn: ${currentQty}, Cần: ${requestQty})`
           );
        }

        // Trừ tồn kho
        stock.quantity = currentQty - requestQty;
        await stockRepo.save(stock);

        // Tạo chi tiết phiếu xuất
        const issueItem = new StockIssueItemEntity();
        issueItem.productId = productId;
        issueItem.quantity = requestQty;
        // issueItem.stockIssue = newIssue; (TypeORM tự link khi save cascade)
        
        issueItems.push(issueItem);
      }

      // 5. Lưu Phiếu Xuất cùng các Item (Cascade)
      newIssue.items = issueItems;
      const savedIssue = await issueRepo.save(newIssue);

      await queryRunner.commitTransaction();
      return savedIssue;

    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error; 
    } finally {
      await queryRunner.release();
    }
  }

  // Hàm sinh mã code
  private async generateCode(queryRunner: any): Promise<string> {
      const dateStr = new Date().toISOString().slice(2, 10).replace(/-/g, ""); // 260131
      const count = await queryRunner.manager.count(StockIssueEntity);
      const index = (count + 1).toString().padStart(4, "0");
      return `PX-${dateStr}-${index}`;
  }
}