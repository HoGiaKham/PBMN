import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { LogAdValidatedUseCase } from "src/domains/workflow-logs/application/use-cases/log-ad-validated.usecase";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { IJobHandler } from "../../../interfaces/job-handler.interface";
import { WorkflowValidateJob } from "../../../interfaces/workflow-jobs";
import { getCurrentDateInTimezone } from "src/common/helper/date-time.helper";

type EvalLeaf = {
  kind: "leaf";
  key: string;
  keys?: string[];
  operator: string;
  expectedValue: any;
  actualValue: any;
  result: boolean;
  error?: string;
};

type EvalGroup = {
  kind: "group";
  logic: "AND" | "OR";
  result: boolean;
  children: EvalNode[];
};

type EvalNode = EvalLeaf | EvalGroup;

@Injectable()
export class WorkflowValidateHandler
  implements IJobHandler<WorkflowValidateJob>
{
  private readonly logger = new Logger(WorkflowValidateHandler.name);
  readonly key = JOBS.WORKFLOW_VALIDATE;

  constructor(private readonly logAdValidatedUseCase: LogAdValidatedUseCase) {}

  async handle(job: Job<WorkflowValidateJob>) {
    const { ad, metadata, currentNodeId, _ctx } = job.data;
    type WorkflowEdge = { type: string; target: string };
    type WorkflowNodeMeta = {
      id: string;
      data: {
        type: string;
        condition?: unknown;
        action?: unknown;
      };
    };

    const { nodes, edges } = (metadata as {
      nodes: Record<string, WorkflowNodeMeta>;
      edges: Record<string, WorkflowEdge[]>;
    }) ?? { nodes: {}, edges: {} };
    // console.log(JSON.stringify(ad, null, 2));

    const nextEdges: WorkflowEdge[] = [...(edges[currentNodeId] ?? [])];
    const actions = new Set<string>();

    // Mảng log chi tiết (mỗi phần tử tương ứng 1 node đã đi qua)
    const traversalLogs: any[] = [];

    while (nextEdges.length > 0) {
      const edge = nextEdges.shift();
      if (!edge) continue;
      const { target } = edge;
      const currentNode = nodes[target];
      if (!currentNode) continue;

      if (currentNode.data.type === "condition" && currentNode.data.condition) {
        // Build cây evaluate chi tiết cho condition node
        let evalTree: EvalNode;
        try {
          evalTree = this.evaluateConditionTree(ad, currentNode.data.condition);
        } catch (e: any) {
          // Nếu bản thân evaluate throw lỗi cấp node, coi như fail
          evalTree = {
            kind: "leaf",
            key: "_exception_",
            operator: "exception",
            expectedValue: null,
            actualValue: null,
            result: false,
            error: String(e?.message ?? e),
          };
        }

        const pass = evalTree.result;

        // Push đầy đủ evalTree để xem được mọi leaf & group con
        traversalLogs.push({
          nodeId: currentNode.id,
          type: "condition",
          evalTree,
          result: pass,
          timestamp: new Date().toISOString(),
        });

        // Điều hướng theo kết quả
        const newEdges = edges[currentNode.id] ?? [];
        for (const nextEdge of newEdges) {
          if (pass && nextEdge.type === "true") nextEdges.push(nextEdge);
          else if (!pass && nextEdge.type === "false") nextEdges.push(nextEdge);
          else if (nextEdge.type === "continue") nextEdges.push(nextEdge);
        }
      } else if (currentNode.data.type === "action") {
        actions.add(currentNode.id);

        traversalLogs.push({
          actionId: currentNode.id,
          type: "action",
          action: currentNode.data?.action,
          timestamp: new Date().toISOString(),
        });
      }
    }

    // console.log(JSON.stringify(traversalLogs, null, 2));

    // Lưu log tổng hợp 1 lần (gồm cả eval tree của từng condition node)
    await this.logAdValidatedUseCase.execute(
      {
        batchId: _ctx.batchId,
        workflowRunId: _ctx.workflowRunId,
        workflowAccountRunId: _ctx.workflowAccountRunId,
      },
      String(ad.id),
      true,
      {
        reason: "WORKFLOW_PATH",
        data: {
          traversalLogs,
          actions: Array.from(actions),
        },
      },
    );

    return { ok: true, ad, actions: Array.from(actions), traversalLogs };
  }

  /**
   * Evaluate condition thành một CÂY (tree) chi tiết:
   * - group: { logic, children[], result }
   * - leaf:  { key, operator, expectedValue, actualValue, result }
   *
   * Hỗ trợ key dạng dot-path (vd: "insights.data.0.spend"),
   * fallback: nếu không có dot-path thì thử ad.insights.data[0][key] như cũ.
   */
  private evaluateConditionTree(ad: any, condition: any): EvalNode {
    if (!condition) {
      return {
        kind: "leaf",
        key: "_empty_",
        operator: "always_true",
        expectedValue: true,
        actualValue: true,
        result: true,
      };
    }

    // Nhóm điều kiện (AND/OR) có children
    if (
      condition.type === "group" &&
      Array.isArray(condition.children) &&
      condition.children.length >= 1
    ) {
      const logic: "AND" | "OR" =
        condition.logic === "OR" ? "OR" : ("AND" as const);

      const children = condition.children.map((child: any) =>
        this.evaluateConditionTree(ad, child),
      );

      const result =
        logic === "AND"
          ? children.every((c) => c.result)
          : children.some((c) => c.result);

      return {
        kind: "group",
        logic,
        children,
        result,
      };
    }

    // Leaf condition
    const key: string = condition.key;
    const keys: string[] = condition.keys;
    const expectedValue = condition.value;
    const operator: string = condition.operator;

    let actualValue: any;
    let result = false;
    let error: string | undefined = undefined;

    try {
      actualValue = this.getValueByPath(ad, { key, keys });
      result = this.compare(operator, actualValue, expectedValue);
    } catch (e: any) {
      error = String(e?.message ?? e);
      result = false;
    }

    const leaf: EvalLeaf = {
      kind: "leaf",
      key,
      keys,
      operator,
      expectedValue,
      actualValue,
      result,
      ...(error ? { error } : {}),
    };

    return leaf;
  }

  /**
   * So sánh với các operator cơ bản. Có ép kiểu number khi phù hợp.
   * Nếu actualValue là string số, sẽ Number() trước cho các toán tử số.
   */
  private compare(operator: string, actual: any, expected: any): boolean {
    switch (operator) {
      case "gt":
        return Number(actual) > Number(expected);
      case "gte":
        return Number(actual) >= Number(expected);
      case "lt":
        return Number(actual) < Number(expected);
      case "lte":
        return Number(actual) <= Number(expected);
      case "eq":
        // dùng == để chấp nhận "3" == 3 như trước đây
        // nếu muốn nghiêm ngặt, đổi thành ===
        return actual == expected;
      case "neq":
        return actual != expected;
      case "includes":
        if (actual == null) return false;
        if (Array.isArray(actual)) return actual.includes(expected);
        return String(actual).includes(String(expected));
      case "regex":
        if (expected instanceof RegExp) {
          return expected.test(String(actual));
        }
        try {
          const re = new RegExp(String(expected));
          return re.test(String(actual));
        } catch {
          return false;
        }
      default:
        // không rõ operator => coi như true để không chặn luồng
        return true;
    }
  }

  /**
   * Lấy giá trị theo dot-path an toàn: "a.b.0.c"
   * Hỗ trợ cả ký hiệu bracket số bằng cách thay thành dot (vd: "a.b[0].c")
   */
  private getValueByPath(
    obj: any,
    pathObj: { key: string; keys?: string[] },
  ): any {
    if (!pathObj || typeof pathObj !== "object") return undefined;

    const { key, keys } = pathObj;
    if (!key) return undefined;

    const length = obj?.insights?.data?.length;

    // Nếu đang check ngày tạo → trả về số lượng insight luôn
    if (key === "start_time") {
      return length;
    }

    const today = getCurrentDateInTimezone("Asia/Ho_Chi_Minh");
    const insightsData = obj?.insights?.data;
    const lastInsight = insightsData?.[length - 1];

    let data: any = undefined; // 👈 đưa ra ngoài

    if (lastInsight) {
      const { date_start, date_stop } = lastInsight;
      if (date_start === today && date_stop === today) {
        data = lastInsight[key];
      } else {
        return undefined; // ⬅️ không cần xử lý tiếp
      }
    } else {
      return undefined;
    }

    // Nếu có keys → chọn theo priority
    if (Array.isArray(keys) && keys.length > 0) {
      if (!data) return undefined;
      return this.pickFirstByPriority(data, keys);
    }

    // Nếu không có keys → trả trực tiếp
    return data;
  }

  private pickFirstByPriority(
    data: { action_type?: string; value?: unknown }[] | null | undefined,
    keys: string[],
  ): number {
    if (!data || !keys?.length) return 0;
    const hit = keys.find((t) => data.some((a) => a?.action_type === t));
    return hit
      ? Number(data.find((a) => a?.action_type === hit)?.value || 0)
      : 0;
  }
}
