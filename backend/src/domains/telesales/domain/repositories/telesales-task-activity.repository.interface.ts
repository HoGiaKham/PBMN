import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { TelesalesTaskActivityEntity } from "../entities/telesales-task-activity.entity";

export interface ITelesalesTaskActivityRepository {
  findByFromStatusId(
    fromStatusId: string | null,
  ): Promise<TelesalesTaskActivityEntity[]>;

  findById(id: string): Promise<TelesalesTaskActivityEntity | null>;

  create(
    data: Partial<TelesalesTaskActivityEntity>,
  ): Promise<TelesalesTaskActivityEntity>;

  update(
    id: string,
    data: Partial<TelesalesTaskActivityEntity>,
  ): Promise<TelesalesTaskActivityEntity>;

  delete(id: string): Promise<void>;

  findAll(params: {
    page?: number;
    limit?: number;
    isActive?: boolean;
    fromStatusId?: string | null;
    toStatusId?: string;
    actionId?: string;
  }): Promise<PaginatedResult<TelesalesTaskActivityEntity>>;

  /**
   * Kiểm tra xem status có đang được sử dụng trong activities không
   */
  isStatusUsed(statusId: string): Promise<boolean>;

  /**
   * Kiểm tra xem action có đang được sử dụng trong activities không
   */
  isActionUsed(actionId: string): Promise<boolean>;
}
