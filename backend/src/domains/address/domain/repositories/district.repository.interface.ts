import { DistrictEntity } from "../entities/district.entity";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

export interface FindAllDistrictsOptions {
  provinceId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface IDistrictRepository {
  findById(id: string): Promise<DistrictEntity | null>;
  findByCode(code: string): Promise<DistrictEntity | null>;
  findByProvinceId(provinceId: string): Promise<DistrictEntity[]>;
  findAll(): Promise<DistrictEntity[]>;
  findAllPaginated(
    options: FindAllDistrictsOptions,
  ): Promise<PaginatedResult<DistrictEntity>>;
  create(entity: Partial<DistrictEntity>): Promise<DistrictEntity>;
  update(id: string, entity: Partial<DistrictEntity>): Promise<void>;
  delete(id: string): Promise<void>;
}
