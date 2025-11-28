import { ProvinceEntity } from "../entities/province.entity";

export interface IProvinceRepository {
  findById(id: string): Promise<ProvinceEntity | null>;
  findByCode(code: string): Promise<ProvinceEntity | null>;
  findAll(): Promise<ProvinceEntity[]>;
  create(entity: Partial<ProvinceEntity>): Promise<ProvinceEntity>;
  update(id: string, entity: Partial<ProvinceEntity>): Promise<void>;
  delete(id: string): Promise<void>;
}

