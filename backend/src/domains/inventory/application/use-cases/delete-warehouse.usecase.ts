import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { WarehouseRepositoryToken } from 'src/shared/tokens/di.tokens';
import { IWarehouseRepository } from '../../domain/repositories/warehouse.repository.interface';

@Injectable()
export class DeleteWarehouseUseCase {
  constructor(
    @Inject(WarehouseRepositoryToken)
    private readonly warehouseRepository: IWarehouseRepository,
  ) {}

  async execute(id: string): Promise<void> {
    const existing = await this.warehouseRepository.findById(id);
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy kho với ID: ${id}`);
    }
    
    await this.warehouseRepository.delete(id);
  }
}