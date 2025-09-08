import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { IJobHandler } from "../../../interfaces/job-handler.interface";
import { WorkflowValidateJob } from "../../../interfaces/workflow-jobs";

@Injectable()
export class WorkflowValidateHandler
  implements IJobHandler<WorkflowValidateJob>
{
  private readonly logger = new Logger(WorkflowValidateHandler.name);
  readonly key = JOBS.WORKFLOW_VALIDATE;

  constructor() {}

  async handle(job: Job<WorkflowValidateJob>) {
    const { ad, metadata, currentNodeId } = job.data;
    const { nodes, edges } = metadata;
    const nextEdges: { type: string; target: string }[] =
      edges[currentNodeId] ?? [];
    const actions = new Set<string>();

    while (nextEdges.length > 0) {
      const edge = nextEdges.shift();
      if (!edge) continue;
      const { target } = edge;
      const currentNode = nodes[target];
      if (!currentNode) continue;
      if (currentNode.data.type === "condition" && currentNode.data.condition) {
        const resultCondition = this.evaluateCondition(
          ad,
          currentNode.data.condition,
        );
        const newEdges = edges[currentNode.id];

        for (const nextEdge of newEdges) {
          if (resultCondition && nextEdge.type === "true") {
            nextEdges.push(nextEdge);
          } else if (!resultCondition && nextEdge.type === "false") {
            nextEdges.push(nextEdge);
          } else if (nextEdge.type === "continue") {
            nextEdges.push(nextEdge);
          }
        }
      } else if (currentNode.data.type === "action") {
        actions.add(currentNode.id);
      }
    }

    return { ok: true, ad: ad, actions: Array.from(actions) };
  }

  // Evaluate condition group/leaf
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

    // leaf condition
    const value = ad?.insights?.data?.[0]?.[condition.key];
    // console.log("value insight of " + condition.key, value);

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
