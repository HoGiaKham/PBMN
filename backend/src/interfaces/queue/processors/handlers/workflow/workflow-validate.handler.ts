import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { WorkflowLogsService } from "src/domains/workflow-logs/workflow-logs.service";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { IJobHandler } from "../../../interfaces/job-handler.interface";
import { WorkflowValidateJob } from "../../../interfaces/workflow-jobs";

@Injectable()
export class WorkflowValidateHandler
  implements IJobHandler<WorkflowValidateJob>
{
  private readonly logger = new Logger(WorkflowValidateHandler.name);
  readonly key = JOBS.WORKFLOW_VALIDATE;

  constructor(private readonly logs: WorkflowLogsService) {}

  async handle(job: Job<WorkflowValidateJob>) {
    const { ad, metadata, currentNodeId, _ctx } = job.data as any;

    const { nodes, edges } = metadata;
    const nextEdges: { type: string; target: string }[] =
      edges[currentNodeId] ?? [];
    const actions = new Set<string>();

    // if (ad.id === "120232546994930127") {
    //   console.dir(job.data.accountId, { depth: null });
    //   console.dir(job.data.channelId, { depth: null });
    // }

    while (nextEdges.length > 0) {
      const edge = nextEdges.shift();
      if (!edge) continue;
      const { target } = edge;
      const currentNode = nodes[target];
      if (!currentNode) continue;

      if (currentNode.data.type === "condition" && currentNode.data.condition) {
        // evaluate điều kiện
        let pass = true;
        try {
          pass = this.evaluateCondition(ad, currentNode.data.condition);
        } catch (e: any) {
          // nếu evaluate lỗi => coi như FAIL và log lý do
          pass = false;
          await this.logs.adValidated(
            {
              batchId: _ctx.batchId,
              workflowRunId: _ctx.workflowRunId,
              workflowAccountRunId: _ctx.workflowAccountRunId,
            },
            String(ad.id),
            false,
            {
              reason: "VALIDATE_EXCEPTION",
              ruleId: currentNode.id,
              data: { error: String(e?.message ?? e) },
            },
          );
          // tiếp tục duyệt các nhánh theo FAIL
        }

        // ghi log cho điều kiện này
        if (pass) {
          await this.logs.adValidated(
            {
              batchId: _ctx.batchId,
              workflowRunId: _ctx.workflowRunId,
              workflowAccountRunId: _ctx.workflowAccountRunId,
            },
            String(ad.id),
            true,
            // pass: có thể không cần reason; nếu muốn lưu ruleId để truy vết:
            {
              ruleId: currentNode.id,
              data: {
                currentNodeId: currentNode.id,
                condition: currentNode.data.condition,
                ad: ad,
              },
            },
          );
        } else {
          await this.logs.adValidated(
            {
              batchId: _ctx.batchId,
              workflowRunId: _ctx.workflowRunId,
              workflowAccountRunId: _ctx.workflowAccountRunId,
            },
            String(ad.id),
            false,
            {
              reason: "CONDITION_FAILED",
              ruleId: currentNode.id,
              data: { condition: currentNode.data.condition, ad: ad },
            },
          );
        }

        // đẩy tiếp nhánh theo kết quả
        const newEdges = edges[currentNode.id] ?? [];
        for (const nextEdge of newEdges) {
          if (pass && nextEdge.type === "true") nextEdges.push(nextEdge);
          else if (!pass && nextEdge.type === "false") nextEdges.push(nextEdge);
          else if (nextEdge.type === "continue") nextEdges.push(nextEdge);
        }
      } else if (currentNode.data.type === "action") {
        actions.add(currentNode.id);
      }
    }

    return { ok: true, ad, actions: Array.from(actions) };
  }

  // Evaluate condition group/leaf (giữ nguyên)
  private evaluateCondition(ad: any, condition: any): boolean {
    if (!condition) return true;

    if (condition.type === "group" && Array.isArray(condition.children)) {
      if (condition.logic === "AND") {
        return condition.children.every((child) =>
          this.evaluateCondition(ad, child),
        );
      }
      if (condition.logic === "OR") {
        return condition.children.some((child) =>
          this.evaluateCondition(ad, child),
        );
      }
      return true;
    }

    const value = ad?.insights?.data?.[0]?.[condition.key];

    switch (condition.operator) {
      case "gt":
        return value > Number(condition.value);
      case "gte":
        return value >= Number(condition.value);
      case "lt":
        return value < Number(condition.value);
      case "lte":
        return value <= Number(condition.value);
      case "eq":
        return value == condition.value;
      default:
        return true;
    }
  }
}
