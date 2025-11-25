export interface CreateScheduledActionLogMetadataDto {
  actionId: string;
  activityId: string;
  fromStatusId: string;
  toStatusId: string;
  delayMs: number;
  executedAt: string;
}

