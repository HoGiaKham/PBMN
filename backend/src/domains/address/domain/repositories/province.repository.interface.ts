import { ProvinceEntity } from "../entities/province.entity";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

export interface FindAllProvincesOptions {
  search?: string;
  page?: number;
  limit?: number;
}

export interface IProvinceRepository {
  findById(id: string): Promise<ProvinceEntity | null>;
  findByCode(code: string): Promise<ProvinceEntity | null>;
  findAll(): Promise<ProvinceEntity[]>;
  findAllPaginated(
    options: FindAllProvincesOptions,
  ): Promise<PaginatedResult<ProvinceEntity>>;
  create(entity: Partial<ProvinceEntity>): Promise<ProvinceEntity>;
  update(id: string, entity: Partial<ProvinceEntity>): Promise<void>;
  delete(id: string): Promise<void>;
}
