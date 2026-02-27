import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { StockIssueEntity } from "../../domain/entities/stock-issue.entity";
import { GetStockIssuesDto } from "../dto/get-stock-issues.dto";

@Injectable()
export class GetStockIssuesUseCase {
  constructor(
    @InjectRepository(StockIssueEntity)
    private readonly stockIssueRepo: Repository<StockIssueEntity>,
  ) {}

  async execute(dto: GetStockIssuesDto) {
    const { page = 1, limit = 20, search, warehouseId } = dto;
    const skip = (page - 1) * limit;

    // QueryBuilder để join các bảng liên quan
    const query = this.stockIssueRepo.createQueryBuilder("issue")
      .leftJoinAndSelect("issue.warehouse", "warehouse") // Lấy tên kho
      .leftJoinAndSelect("issue.order", "order")         // Lấy thông tin đơn hàng
      .leftJoinAndSelect("issue.createdBy", "user")      // Lấy người tạo
      .orderBy("issue.issueDate", "DESC")                // Sắp xếp mới nhất lên đầu
      .skip(skip)
      .take(limit);

    // Tìm kiếm theo Mã phiếu hoặc Mã đơn hàng
    if (search) {
      query.andWhere(
        "(issue.code ILIKE :search OR order.orderNumber ILIKE :search)", 
        { search: `%${search}%` }
      );
    }

    // Lọc theo kho
    if (warehouseId) {
      query.andWhere("issue.warehouseId = :warehouseId", { warehouseId });
    }

    const [data, total] = await query.getManyAndCount();

    return {
      data,
      meta: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}