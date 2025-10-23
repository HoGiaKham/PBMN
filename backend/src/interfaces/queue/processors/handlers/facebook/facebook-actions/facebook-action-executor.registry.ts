// src/workflow/actions/action-executor.registry.ts
import { Injectable } from "@nestjs/common";
import { IFacebookActionExecutor } from "./facebook-action-executor.interface";
import { FacebookMessageExecutor } from "./facebook-message.executor";
import { FacebookDeliveryExecutor } from "./facebook-delivery.executor";
import { FacebookCommentExecutor } from "./facebook-comment.executor";

@Injectable()
export class FacebookActionExecutorRegistry {
  private readonly executors = new Map<string, IFacebookActionExecutor>();

  constructor(
    private readonly facebookMessageExecutor: FacebookMessageExecutor,
    private readonly facebookDeliveryExecutor: FacebookDeliveryExecutor,
    private readonly facebookCommentExecutor: FacebookCommentExecutor,
  ) {
    this.register(facebookMessageExecutor);
    this.register(facebookDeliveryExecutor);
    this.register(facebookCommentExecutor);
  }

  register(executor: IFacebookActionExecutor) {
    this.executors.set(executor.type, executor);
  }

  get(type: string): IFacebookActionExecutor | undefined {
    return this.executors.get(type);
  }
}
