import { DataSourceEnum } from "@/features/table-config/types"

// Toán tử (so sánh, in, not in…)
export type ConditionOperator =
  | "eq" // bằng
  | "neq" // khác
  | "gt" // >
  | "gte" // >=
  | "lt" // <
  | "lte" // <=
// | "in"       // is any of
// | "notIn"    // is not
// | "exists"   // có tồn tại
// | "notExists"// không tồn tại

export const operatorOptions: { label: string; value: ConditionOperator }[] = [
  { label: "Bằng", value: "eq" },
  { label: "Khác", value: "neq" },
  { label: "Lớn hơn", value: "gt" },
  { label: "Lớn hơn hoặc bằng", value: "gte" },
  { label: "Bé hơn", value: "lt" },
  { label: "Bé hơn hoặc bằng", value: "lte" },
]

// Một condition đơn lẻ
export interface Condition {
  id: string
  field?: string
  key?: string
  keys?: string[]
  group?: string
  sources?: DataSourceEnum[]
  operator: ConditionOperator
  value?: string | number
}

// Một nhóm condition (AND/OR)
export interface ConditionGroup {
  id: string
  type: "group"
  logic: "AND" | "OR"
  children: (Condition | ConditionGroup)[]
}
