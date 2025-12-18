import { TelesalesTaskLogEntity } from "../entities/telesales-task-log.entity";

export interface ITelesalesTaskLogRepository {
  findByTaskId(taskId: string): Promise<TelesalesTaskLogEntity[]>;

  findByUserId(
    userId: string,
    limit?: number,
  ): Promise<TelesalesTaskLogEntity[]>;

  create(
    data: Partial<TelesalesTaskLogEntity>,
  ): Promise<TelesalesTaskLogEntity>;
}
