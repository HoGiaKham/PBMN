import { Injectable, Logger } from "@nestjs/common"; 
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";

@Injectable()
export class JobWebhookRegistry {
  private readonly logger = new Logger(JobWebhookRegistry.name);
  private map = new Map<string, IJobHandler>();

  register(handler: IJobHandler) {
    if (handler.keys) {
      handler.keys.forEach((key) => {
        if (this.map.has(key)) {
          this.logger.warn(`Overriding handler for ${key}`);
        }
        this.map.set(key, handler);
      });
    } else if (handler.key) {
      if (this.map.has(handler.key)) {
        this.logger.warn(`Overriding handler for ${handler.key}`);
      }
      this.map.set(handler.key, handler);
    }
  }

  get(key: string) { 
    return this.map.get(key);
  }

  keys() {
    return [...this.map.keys()];
  }
}
