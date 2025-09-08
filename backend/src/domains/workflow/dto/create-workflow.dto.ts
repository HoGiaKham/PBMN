export class CreateOrUpdateWorkflowDto {
  id?: number;
  name: string;
  nodes: any[];
  edges: any[];
  metadata?: any;
  isRunning: boolean;
}
