import { DistrictEntity } from "../entities/district.entity";

export interface IDistrictRepository {
  findById(id: string): Promise<DistrictEntity | null>;
  findByCode(code: string): Promise<DistrictEntity | null>;
  findByProvinceId(provinceId: string): Promise<DistrictEntity[]>;
  findAll(): Promise<DistrictEntity[]>;
  create(entity: Partial<DistrictEntity>): Promise<DistrictEntity>;
  update(id: string, entity: Partial<DistrictEntity>): Promise<void>;
  delete(id: string): Promise<void>;
}

