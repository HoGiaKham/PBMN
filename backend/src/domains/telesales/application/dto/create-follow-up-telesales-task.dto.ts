import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";

export interface CreateFollowUpTaskParams {
  sourceTask: TelesalesTaskEntity;
  targetStatusId: string;
  initiatedBy?: string;
}