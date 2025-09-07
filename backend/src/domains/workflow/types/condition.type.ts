export type Condition = {
  id: string;
  key: string;
  field: number;
  value: string;
  operator: string;
  group?: string;
  source?: string;
};

export type ConditionGroup = {
  id: string;
  type: "group";
  logic: "AND" | "OR";
  children: Array<Condition | ConditionGroup>;
};

// Lấy keys từ condition/group, dưới dạng "source.key"
export function extractSourceKeys(node: Condition | ConditionGroup): string[] {
  if ((node as ConditionGroup).type === "group") {
    return (node as ConditionGroup).children.flatMap((child) =>
      extractSourceKeys(child),
    );
  } else {
    const c = node as Condition;
    return [`${c.source}.${c.key}`];
  }
}

// Lấy toàn bộ source.key trong workflow
export function getWorkflowSourceKeys(nodes: any[]): string[] {
  const keys: string[] = [];
  for (const node of nodes) {
    const conditionRoot = node?.data?.condition;
    if (conditionRoot) {
      keys.push(...extractSourceKeys(conditionRoot));
    }
  }
  return Array.from(new Set(keys)); // bỏ trùng
}

export function buildFacebookFieldsFromKeys(
  keys: string[],
  opts: { insightsParams?: string; ensureCampaignId?: boolean } = {},
): string {
  const { insightsParams, ensureCampaignId = true } = opts;

  const grouped: Record<string, Set<string>> = {};

  for (const k of keys) {
    const [src, field] = k.split(".");
    if (!src || !field) continue;
    if (!grouped[src]) grouped[src] = new Set();
    grouped[src].add(field);
  }

  // campaigns luôn có id
  if (ensureCampaignId) {
    if (!grouped["campaigns"]) grouped["campaigns"] = new Set();
    grouped["campaigns"].add("id");
  }

  const parts: string[] = [];

  for (const [src, fieldsSet] of Object.entries(grouped)) {
    const fields = Array.from(fieldsSet).join(",");
    if (src === "campaigns") {
      parts.push(fields);
    } else if (src === "insights") {
      const head = insightsParams ? `insights.${insightsParams}` : "insights";
      parts.push(`${head}{${fields}}`);
    } else {
      parts.push(`${src}{${fields}}`);
    }
  }

  return parts.join(",");
}

export function mapNodesById(
  nodes: any[],
): Record<string, { type: string; data: any }> {
  return nodes.reduce(
    (acc, node) => {
      acc[node.id] = {
        id: node.id,
        type: node.type,
        data: node.data,
      };
      return acc;
    },
    {} as Record<string, { type: string; data: any }>,
  );
}

export function mapEdgesBySource(
  edges: any[],
): Record<string, { target: string; type: string }[]> {
  return edges.reduce(
    (acc, edge) => {
      const entry = {
        target: edge.target,
        type: edge.data?.type ?? "continue",
      };
      if (!acc[edge.source]) {
        acc[edge.source] = [entry];
      } else {
        acc[edge.source].push(entry);
      }
      return acc;
    },
    {} as Record<string, { target: string; type: string }[]>,
  );
}
