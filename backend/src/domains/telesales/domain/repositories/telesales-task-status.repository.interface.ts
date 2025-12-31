import { TelesalesTaskStatusEntity } from "../entities/telesales-task-status.entity";

export interface ITelesalesTaskStatusRepository {
  findAll(params?: {
    isActive?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{
    data: TelesalesTaskStatusEntity[];
    total: number;
    page: number;
    limit: number;
  }>;

  findById(id: string): Promise<TelesalesTaskStatusEntity | null>;

  findByCode(code: string): Promise<TelesalesTaskStatusEntity | null>;

  findByLabel(label: string): Promise<TelesalesTaskStatusEntity | null>;

  create(
    data: Partial<TelesalesTaskStatusEntity>,
  ): Promise<TelesalesTaskStatusEntity>;

  update(
    id: string,
    data: Partial<TelesalesTaskStatusEntity>,
  ): Promise<TelesalesTaskStatusEntity>;

  delete(id: string): Promise<void>;
}
