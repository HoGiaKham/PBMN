import { Condition, ConditionGroup } from "./condition.type";

export type NodeData = ActionData | ConditionData;

export interface ActionData {
  type: "action";
  title: string;
  subtitle: string;
}

export interface ConditionData {
  type: "condition";
  title?: string;
  subtitle?: string;
  condition: ConditionGroup | Condition;
}

export interface WorkflowNode {
  id: string;
  type: string;
  data: NodeData;
  width: number;
  height: number;
  dragging: boolean;
  position: { x: number; y: number };
  selected: boolean;
  positionAbsolute: { x: number; y: number };
}
