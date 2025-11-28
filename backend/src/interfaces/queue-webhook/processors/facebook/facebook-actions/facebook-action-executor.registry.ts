// src/workflow/actions/action-executor.registry.ts
import { Injectable } from "@nestjs/common";
import { IFacebookActionExecutor } from "./facebook-action-executor.interface";
import { FacebookCommentExecutor } from "./facebook-comment.executor";
import { FacebookDeliveryExecutor } from "./facebook-delivery.executor";
import { FacebookMessageExecutor } from "./facebook-message.executor";
import { FacebookReferralExecutor } from "./facebook-referral.executor";

@Injectable()
export class FacebookActionExecutorRegistry {
  private readonly executors = new Map<string, IFacebookActionExecutor>();

  constructor(
    private readonly facebookMessageExecutor: FacebookMessageExecutor,
    private readonly facebookDeliveryExecutor: FacebookDeliveryExecutor,
    private readonly facebookCommentExecutor: FacebookCommentExecutor,
    private readonly facebookReferralExecutor: FacebookReferralExecutor,
  ) {
    this.register(facebookMessageExecutor);
    this.register(facebookDeliveryExecutor);
    this.register(facebookCommentExecutor);
    this.register(facebookReferralExecutor);
  }

  register(executor: IFacebookActionExecutor) {
    this.executors.set(executor.type, executor);
  }

  get(type: string): IFacebookActionExecutor | undefined {
    return this.executors.get(type);
  }
}


