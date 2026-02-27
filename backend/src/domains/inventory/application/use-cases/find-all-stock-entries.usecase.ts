import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { StockEntryEntity } from '../../domain/entities/stock-entry.entity';
import { GetStockEntriesDto } from '../dto/get-stock-entries.dto';

@Injectable()
export class FindAllStockEntriesUseCase {
  constructor(
    @InjectRepository(StockEntryEntity)
    private readonly repository: Repository<StockEntryEntity>,
  ) {}

  async execute(dto: GetStockEntriesDto) {
    const { page = 1, limit = 10, search, warehouseId } = dto;
    const skip = (page - 1) * limit;

    const query = this.repository.createQueryBuilder('entry')
      .leftJoinAndSelect('entry.warehouse', 'warehouse') // Join để lấy tên kho
      .leftJoinAndSelect('entry.items', 'items')         // Join lấy chi tiết SP (optional)
      .orderBy('entry.createdAt', 'DESC')
      .skip(skip)
      .take(limit);

    // Filter theo mã phiếu hoặc ghi chú
    if (search) {
      query.andWhere(
        '(entry.code ILIKE :search OR entry.note ILIKE :search)', 
        { search: `%${search}%` }
      );
    }

    // Filter theo kho
    if (warehouseId) {
      query.andWhere('entry.warehouseId = :warehouseId', { warehouseId });
    }

    const [data, total] = await query.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}