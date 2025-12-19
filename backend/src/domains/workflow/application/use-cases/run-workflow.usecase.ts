import { Injectable } from "@nestjs/common";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { WorkflowProducer } from "src/interfaces/queue/producers/workflow.producer";

/**
 * Use case: Chạy workflow
 */
@Injectable()
export class RunWorkflowUseCase {
  constructor(private readonly workflowProducer: WorkflowProducer) {}

  async execute(workflows: Array<string | number>): Promise<HttpResult> {
    const normalized = (workflows ?? [])
      .map((value) =>
        typeof value === "string" ? value.trim() : String(value),
      )
      .filter((value) => value.length > 0);

    const result = await this.workflowProducer.enqueueAutomation({
      trigger: "default",
      workflows: normalized,
    });
    return { success: true, message: "Chạy workflow thành công", data: result };
  }
}
