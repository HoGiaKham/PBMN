import { ScheduleType } from "../types/enums";

export class CreateOrUpdateWorkflowDto {
  id?: number;
  name: string;
  scheduleType: ScheduleType;
  time: string;
  nodes: any[];
  edges: any[];
  metadata?: {
    nodes: any;
    edges: any;
    keys: any;
    fields: any;
  };
  isRunning: boolean;
}
