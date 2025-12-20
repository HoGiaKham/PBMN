import { TelesalesFlowDataEntity } from "../entities/telesales-flow-data.entity";
import { ApproveStatus } from "src/shared/enums/telesales.enums";

export const TELESALES_FLOW_DATA_REPOSITORY_TOKEN = "TELESALES_FLOW_DATA_REPOSITORY";

export interface ITelesalesFlowDataRepository {
  findAll(params: {
    search?: string;
    isActive?: boolean;
    flowId?: string;
    flowIds?: string[]; // Query theo nhiều flowIds
    approveStatus?: ApproveStatus;
    userId?: string;
    type?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: TelesalesFlowDataEntity[];
    total: number;
    page: number;
    limit: number;
  }>;

  findById(id: string): Promise<TelesalesFlowDataEntity | null>;

  /**
   * Tìm tất cả TelesalesFlowData theo danh sách flowIds (không phân trang)
   * Dùng để lấy flow-data cho nhiều flows cùng lúc
   */
  findByFlowIds(flowIds: string[]): Promise<TelesalesFlowDataEntity[]>;

  /**
   * Tìm TelesalesFlowData đang active và approved theo link (cho type ladi-page)
   * Dùng để lấy flowId từ link trong webhook
   */
  findActiveByLink(link: string): Promise<TelesalesFlowDataEntity | null>;

  /**
   * Tìm TelesalesFlowData đang active với cùng link và flowId (trừ id hiện tại)
   * Dùng để check conflict trước khi approve
   */
  findActiveByLinkAndFlowId(
    link: string,
    flowId: string,
    excludeId?: string,
  ): Promise<TelesalesFlowDataEntity | null>;

  create(data: Partial<TelesalesFlowDataEntity>): Promise<TelesalesFlowDataEntity>;

  update(id: string, data: Partial<TelesalesFlowDataEntity>): Promise<TelesalesFlowDataEntity>;

  delete(id: string): Promise<void>;

  approve(
    id: string,
    flowId: string | undefined,
    approvedBy: string,
  ): Promise<TelesalesFlowDataEntity>;

  reject(
    id: string,
  ): Promise<TelesalesFlowDataEntity>;
}


