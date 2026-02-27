import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { WarehouseRepositoryToken } from "src/shared/tokens/di.tokens";
import { IWarehouseRepository } from "../../domain/repositories/warehouse.repository.interface";
import { CreateWarehouseDto } from "../dto/create-warehouse.dto";
import { WarehouseEntity } from "../../domain/entities/warehouse.entity";

@Injectable()
export class CreateWarehouseUseCase {
  constructor(
    @Inject(WarehouseRepositoryToken)
    private readonly warehouseRepository: IWarehouseRepository
  ) {}

  async execute(dto: CreateWarehouseDto): Promise<WarehouseEntity> {
    // 1. Check trùng mã kho
    const existing = await this.warehouseRepository.findByCode(dto.code);
    if (existing) {
      throw new ConflictException(`Mã kho '${dto.code}' đã tồn tại.`);
    }

    // 2. Tạo mới
    return await this.warehouseRepository.create(dto);
  }
}