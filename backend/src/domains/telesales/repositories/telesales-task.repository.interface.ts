import { TelesalesTaskEntity } from "../entities/telesales-task.entity";

export interface ITelesalesTaskRepository {
  findAll(params: {
    phone?: string;
    status?: string;
    userId?: string;
    adsUserId?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: TelesalesTaskEntity[];
    total: number;
    page: number;
    limit: number;
  }>;

  findById(id: string): Promise<TelesalesTaskEntity | null>;

  create(data: Partial<TelesalesTaskEntity>): Promise<TelesalesTaskEntity>;

  update(id: string, data: Partial<TelesalesTaskEntity>): Promise<TelesalesTaskEntity>;

  delete(id: string): Promise<void>;
}

