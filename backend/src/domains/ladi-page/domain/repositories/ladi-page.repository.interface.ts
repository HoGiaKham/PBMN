import { LadiPageEntity } from "../entities/ladi-page.entity";

export const LADI_PAGE_REPOSITORY_TOKEN = "LADI_PAGE_REPOSITORY";

export interface ILadiPageRepository {
  findAll(params: {
    search?: string;
    isActive?: boolean;
    flowId?: string;
    approved?: boolean;
    needApprove?: boolean;
    userId?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: LadiPageEntity[];
    total: number;
    page: number;
    limit: number;
  }>;

  findById(id: string): Promise<LadiPageEntity | null>;

  create(data: Partial<LadiPageEntity>): Promise<LadiPageEntity>;

  update(id: string, data: Partial<LadiPageEntity>): Promise<LadiPageEntity>;

  delete(id: string): Promise<void>;

  approve(id: string, flowId: string, approvedBy: string): Promise<LadiPageEntity>;
}

