import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { WarehouseRepositoryToken } from 'src/shared/tokens/di.tokens'; // Check lại path import token
import { IWarehouseRepository } from '../../domain/repositories/warehouse.repository.interface';
import { WarehouseEntity } from '../../domain/entities/warehouse.entity';

@Injectable()
export class FindWarehouseByIdUseCase {
  constructor(
    @Inject(WarehouseRepositoryToken)
    private readonly warehouseRepository: IWarehouseRepository,
  ) {}

  async execute(id: string): Promise<WarehouseEntity> {
    const warehouse = await this.warehouseRepository.findById(id);
    if (!warehouse) {
      throw new NotFoundException(`Không tìm thấy kho với ID: ${id}`);
    }
    return warehouse;
  }
}