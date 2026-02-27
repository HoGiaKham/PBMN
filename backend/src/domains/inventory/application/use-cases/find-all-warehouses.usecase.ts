import { Inject, Injectable } from '@nestjs/common';
import { WarehouseRepositoryToken } from 'src/shared/tokens/di.tokens';
import { IWarehouseRepository } from '../../domain/repositories/warehouse.repository.interface';
import { GetWarehousesDto } from '../dto/get-warehouse.dto';

@Injectable()
export class FindAllWarehousesUseCase {
  constructor(
    @Inject(WarehouseRepositoryToken)
    private readonly warehouseRepository: IWarehouseRepository,
  ) {}

  async execute(dto: GetWarehousesDto) {
    return await this.warehouseRepository.findAll(dto);
  }
}