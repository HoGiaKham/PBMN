export type Condition = {
  id: string;
  key: string;
  field: number;
  value: string;
  operator: string;
  group?: string;
  sources?: string[];
  keys?: string[];
};

export type ConditionGroup = {
  id: string;
  type: "group";
  logic: "AND" | "OR";
  children: Array<Condition | ConditionGroup>;
};
