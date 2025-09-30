import { Job } from "bullmq";

export interface IJobHandler<T = any> {
  readonly key?: string;
  readonly keys?: string[];
  handle(job: Job<T, any, string>): Promise<any>;
}
