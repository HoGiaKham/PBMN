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

  /**
   * Tìm LadiPage đang active và approved theo link
   * Dùng để lấy flowId từ link trong webhook
   */
  findActiveByLink(link: string): Promise<LadiPageEntity | null>;

  /**
   * Tìm LadiPage đang active với cùng link và flowId (trừ id hiện tại)
   * Dùng để check conflict trước khi approve
   */
  findActiveByLinkAndFlowId(
    link: string,
    flowId: string,
    excludeId?: string,
  ): Promise<LadiPageEntity | null>;

  create(data: Partial<LadiPageEntity>): Promise<LadiPageEntity>;

  update(id: string, data: Partial<LadiPageEntity>): Promise<LadiPageEntity>;

  delete(id: string): Promise<void>;

  approve(
    id: string,
    flowId: string,
    approvedBy: string,
  ): Promise<LadiPageEntity>;
}
