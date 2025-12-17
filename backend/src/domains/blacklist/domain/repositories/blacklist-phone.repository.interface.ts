import { BlacklistPhoneEntity } from "../entities/blacklist-phone.entity";

export const BLACKLIST_PHONE_REPOSITORY_TOKEN = "BLACKLIST_PHONE_REPOSITORY";

export interface IBlacklistPhoneRepository {
  findAll(params: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: BlacklistPhoneEntity[];
    total: number;
    page: number;
    limit: number;
  }>;

  create(data: Partial<BlacklistPhoneEntity>): Promise<BlacklistPhoneEntity>;

  update(id: string, data: Partial<BlacklistPhoneEntity>): Promise<BlacklistPhoneEntity>;

  delete(id: string): Promise<void>;
}

