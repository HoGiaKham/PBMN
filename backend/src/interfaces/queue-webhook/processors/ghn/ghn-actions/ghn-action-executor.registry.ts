import { Injectable } from "@nestjs/common";
import { GHNSwitchStatusExecutor } from "../ghn-action-executors/ghn-switch-status.executor";
import { GHNUpdateFeeExecutor } from "../ghn-action-executors/ghn-update-fee.executor";
import { IGHNActionExecutor } from "./ghn-action-executor.interface";
import { GHNActionType } from "src/interfaces/queue-webhook/interfaces/webhook-action-result.type";

@Injectable()
export class GHNActionExecutorRegistry {
  private readonly executors = new Map<GHNActionType, IGHNActionExecutor>();

  constructor(
    private readonly ghnSwitchStatusExecutor: GHNSwitchStatusExecutor,
    private readonly ghnUpdateFeeExecutor: GHNUpdateFeeExecutor,
  ) {
    this.executors.set("switch_status", ghnSwitchStatusExecutor);
    this.executors.set("update_fee", ghnUpdateFeeExecutor);
  }

  register(executor: IGHNActionExecutor) {
    this.executors.set(executor.type as GHNActionType, executor);
  }

  get(type: string): IGHNActionExecutor | undefined {
    return this.executors.get(type as GHNActionType);
  }
}
