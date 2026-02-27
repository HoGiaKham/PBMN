import { GetWarehousesDto } from "../../application/dto/get-warehouse.dto";
import { WarehouseEntity } from "../entities/warehouse.entity";

export interface IWarehouseRepository {
  create(data: Partial<WarehouseEntity>): Promise<WarehouseEntity>;
  update(id: string, data: Partial<WarehouseEntity>): Promise<WarehouseEntity>;
  delete(id: string): Promise<void>;
  findById(id: string): Promise<WarehouseEntity | null>;
  findByCode(code: string): Promise<WarehouseEntity | null>;
  findAll(params: GetWarehousesDto): Promise<{ data: WarehouseEntity[]; total: number }>;
}