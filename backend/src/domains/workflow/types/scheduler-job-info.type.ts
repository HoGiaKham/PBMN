export interface SchedulerJobInfo {
  name: string;
  key: string;
  every?: number;
  pattern?: string;
  next?: number;
  tz?: string;
  template?: any;
}
