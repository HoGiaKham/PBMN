import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, ILike } from "typeorm";
import { IWarehouseRepository } from "../../domain/repositories/warehouse.repository.interface";
import { WarehouseEntity } from "../../domain/entities/warehouse.entity";
import { GetWarehousesDto } from "../../application/dto/get-warehouse.dto";

@Injectable()
export class WarehouseRepository implements IWarehouseRepository {
  constructor(
    @InjectRepository(WarehouseEntity)
    private readonly repository: Repository<WarehouseEntity>
  ) {}

  async create(data: Partial<WarehouseEntity>): Promise<WarehouseEntity> {
    const warehouse = this.repository.create(data);
    return await this.repository.save(warehouse);
  }

  // --- SỬA ĐOẠN NÀY ---
  async update(id: string, data: Partial<WarehouseEntity>): Promise<WarehouseEntity> {
    await this.repository.update(id, data);
    
    // Lấy lại dữ liệu sau khi update
    const updatedItem = await this.findById(id);
    
    // Nếu không tìm thấy (updatedItem là null) -> Báo lỗi ngay
    if (!updatedItem) {
      throw new NotFoundException(`Warehouse with id ${id} not found`);
    }

    return updatedItem;
  }
  // --------------------

  async delete(id: string): Promise<void> {
    await this.repository.delete(id); 
  }

  async findById(id: string): Promise<WarehouseEntity | null> {
    // Ép kiểu { id: id as any } nếu BaseSnowflakeEntity dùng id string mà TypeORM hiểu nhầm
    return await this.repository.findOne({ where: { id } as any });
  }

  async findByCode(code: string): Promise<WarehouseEntity | null> {
    return await this.repository.findOne({ where: { code } });
  }

    async findAll(params: GetWarehousesDto): Promise<{ data: WarehouseEntity[]; total: number }> {
    const { page = 1, limit = 20, search, status } = params;
    const skip = (page - 1) * limit;

    const query = this.repository.createQueryBuilder("warehouse");

    if (search) {
      query.andWhere("(warehouse.name ILIKE :search OR warehouse.code ILIKE :search)", { search: `%${search}%` });
    }

    if (status) {
      query.andWhere("warehouse.status = :status", { status });
    }

    const [data, total] = await query
      .orderBy("warehouse.createdAt", "DESC")
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return { data, total };
  }
}