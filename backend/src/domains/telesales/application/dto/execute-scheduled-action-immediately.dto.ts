export class ExecuteScheduledActionImmediatelyDto {
  /**
   * ID của task chứa scheduled action
   */
  taskId: string;

  /**
   * ID của scheduled action (jobId) trong schedulerMetadata
   * Dùng để xác định job trong BullMQ và scheduled action trong metadata
   */
  jobId: string;
}

