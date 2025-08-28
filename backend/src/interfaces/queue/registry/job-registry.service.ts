import { Injectable, Logger } from "@nestjs/common";
import { IJobHandler } from "../interfaces/job-handler.interface";

@Injectable()
export class JobRegistry {
  private readonly logger = new Logger(JobRegistry.name);
  private map = new Map<string, IJobHandler>();

  register(handler: IJobHandler) {
    if (this.map.has(handler.key)) {
      this.logger.warn(`Overriding handler for ${handler.key}`);
    }
    this.map.set(handler.key, handler);
  }

  get(key: string) {
    return this.map.get(key);
  }

  keys() {
    return [...this.map.keys()];
  }
}
