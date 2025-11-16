import { TelesalesTaskActivityEntity } from "../entities/telesales-task-activity.entity";

export interface ITelesalesTaskActivityRepository {
  findByFromStatusId(
    fromStatusId: string,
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

  findAll(): Promise<TelesalesTaskActivityEntity[]>;

  /**
   * Tìm activity có isInitial = true (activity bắt đầu)
   * Chỉ có 1 activity bắt đầu được phép
   */
  findInitialActivity(): Promise<TelesalesTaskActivityEntity | null>;
}
