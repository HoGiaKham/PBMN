import { TelesalesTaskActionEntity } from "../entities/telesales-task-action.entity";

export interface ITelesalesTaskActionRepository {
  findAll(params?: {
    isActive?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{
    data: TelesalesTaskActionEntity[];
    total: number;
    page: number;
    limit: number;
  }>;

  findById(id: string): Promise<TelesalesTaskActionEntity | null>;

  findByCode(code: string): Promise<TelesalesTaskActionEntity | null>;

  create(
    data: Partial<TelesalesTaskActionEntity>,
  ): Promise<TelesalesTaskActionEntity>;

  update(
    id: string,
    data: Partial<TelesalesTaskActionEntity>,
  ): Promise<TelesalesTaskActionEntity>;

  delete(id: string): Promise<void>;
}

