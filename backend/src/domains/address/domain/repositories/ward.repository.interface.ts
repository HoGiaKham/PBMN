import { WardEntity } from "../entities/ward.entity";

export interface IWardRepository {
  findById(id: string): Promise<WardEntity | null>;
  findByCode(code: string): Promise<WardEntity | null>;
  findByDistrictId(districtId: string): Promise<WardEntity[]>;
  findAll(): Promise<WardEntity[]>;
  create(entity: Partial<WardEntity>): Promise<WardEntity>;
  update(id: string, entity: Partial<WardEntity>): Promise<void>;
  delete(id: string): Promise<void>;
}

