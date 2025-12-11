import { WardEntity } from "../entities/ward.entity";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

export interface FindAllWardsOptions {
  districtId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface IWardRepository {
  findById(id: string): Promise<WardEntity | null>;
  findByCode(code: string): Promise<WardEntity | null>;
  findByDistrictId(districtId: string): Promise<WardEntity[]>;
  findAll(): Promise<WardEntity[]>;
  findAllPaginated(
    options: FindAllWardsOptions,
  ): Promise<PaginatedResult<WardEntity>>;
  create(entity: Partial<WardEntity>): Promise<WardEntity>;
  update(id: string, entity: Partial<WardEntity>): Promise<void>;
  delete(id: string): Promise<void>;
}
