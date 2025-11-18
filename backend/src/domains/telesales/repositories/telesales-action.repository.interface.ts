import { TelesalesActionEntity } from "../entities/telesales-action.entity";

export interface ITelesalesActionRepository {
  findAll(params?: {
    isActive?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{
    data: TelesalesActionEntity[];
    total: number;
    page: number;
    limit: number;
  }>;

  findById(id: string): Promise<TelesalesActionEntity | null>;

  findByCode(code: string): Promise<TelesalesActionEntity | null>;

  create(
    data: Partial<TelesalesActionEntity>,
  ): Promise<TelesalesActionEntity>;

  update(
    id: string,
    data: Partial<TelesalesActionEntity>,
  ): Promise<TelesalesActionEntity>;

  delete(id: string): Promise<void>;
}


