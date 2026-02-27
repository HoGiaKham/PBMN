import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { WarehouseRepositoryToken } from 'src/shared/tokens/di.tokens';
import { IWarehouseRepository } from '../../domain/repositories/warehouse.repository.interface';
import { UpdateWarehouseDto } from '../dto/update-warehouse.dto';
import { WarehouseEntity } from '../../domain/entities/warehouse.entity';

@Injectable()
export class UpdateWarehouseUseCase {
  constructor(
    @Inject(WarehouseRepositoryToken)
    private readonly warehouseRepository: IWarehouseRepository,
  ) {}

  async execute(id: string, dto: UpdateWarehouseDto): Promise<WarehouseEntity> {
    return await this.warehouseRepository.update(id, dto);
  }
}