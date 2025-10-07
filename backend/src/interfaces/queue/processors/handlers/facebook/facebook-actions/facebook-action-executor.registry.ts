// src/workflow/actions/action-executor.registry.ts
import { Injectable } from "@nestjs/common";
import { IFacebookActionExecutor } from "./facebook-action-executor.interface";
import { FacebookMessageExecutor } from "./facebook-message.executor";

@Injectable()
export class FacebookActionExecutorRegistry {
  private readonly executors = new Map<string, IFacebookActionExecutor>();

  constructor(
    private readonly facebookMessageExecutor: FacebookMessageExecutor,
  ) {
    this.register(facebookMessageExecutor);
  }

  register(executor: IFacebookActionExecutor) {
    this.executors.set(executor.type, executor);
  }

  get(type: string): IFacebookActionExecutor | undefined {
    return this.executors.get(type);
  }
}
