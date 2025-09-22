// src/workflow/actions/action-executor.registry.ts
import { Injectable } from "@nestjs/common";
import { CreateNewAdExecutor } from "./create-new-ad.executor";
import { PauseAdExecutor } from "./pause-ad.executor";
import { IActionExecutor } from "./action-executor.interface";

@Injectable()
export class ActionExecutorRegistry {
  private readonly executors = new Map<string, IActionExecutor>();

  constructor(
    private readonly createNewAdExecutor: CreateNewAdExecutor,
    private readonly pauseAdExecutor: PauseAdExecutor,
  ) {
    this.register(createNewAdExecutor);
    this.register(pauseAdExecutor);
  }

  register(executor: IActionExecutor) {
    this.executors.set(executor.type, executor);
  }

  get(type: string): IActionExecutor | undefined {
    return this.executors.get(type);
  }
}
