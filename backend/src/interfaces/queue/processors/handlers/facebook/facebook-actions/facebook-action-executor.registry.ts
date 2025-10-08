// src/workflow/actions/action-executor.registry.ts
import { Injectable } from "@nestjs/common";
import { IFacebookActionExecutor } from "./facebook-action-executor.interface";
import { FacebookMessageExecutor } from "./facebook-message.executor";
import { FacebookDeliveryExecutor } from "./facebook-delivery.executor";

@Injectable()
export class FacebookActionExecutorRegistry {
  private readonly executors = new Map<string, IFacebookActionExecutor>();

  constructor(
    private readonly facebookMessageExecutor: FacebookMessageExecutor,
    private readonly facebookDeliveryExecutor: FacebookDeliveryExecutor,
  ) {
    this.register(facebookMessageExecutor);
    this.register(facebookDeliveryExecutor);
  }

  register(executor: IFacebookActionExecutor) {
    this.executors.set(executor.type, executor);
  }

  get(type: string): IFacebookActionExecutor | undefined {
    return this.executors.get(type);
  }
}
