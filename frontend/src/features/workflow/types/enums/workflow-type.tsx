import {
  LuGitMerge as GitMerge,
  LuMonitorCog as MonitorCog,
  LuSettings as Settings,
  LuSkipForward as SkipForward,
} from "react-icons/lu"
import { ActionWorkflowEnum } from "./action-type"
import type { Condition, ConditionGroup } from "./condition-type"

export enum WorkflowTypeEnum {
  FACEBOOK_ADS = "facebook_ads",
}

export enum MyEdgeDataTypeEnum {
  TRUE = "true",
  FALSE = "false",
  CONTINUE = "continue",
}

export enum MyNodeDataTypeEnum {
  ROOT = "root",
  ACTION = "action",
  CONDITION = "condition",
}

export type MyNodeData = {
  type: MyNodeDataTypeEnum
  title?: string
  description?: string
  condition?: ConditionGroup | Condition
  action?: ActionWorkflowEnum
}

export type MyEdgeData = {
  type: MyEdgeDataTypeEnum
}

export const nodeTypeConfig: Record<
  MyNodeDataTypeEnum,
  {
    label: string
    color: string
    background: string
    icon: React.ReactElement
  }
> = {
  [MyNodeDataTypeEnum.ROOT]: {
    label: "Khởi tạo",
    color: "text-blue-600",
    background: "bg-blue-50",
    icon: <MonitorCog size={21} />,
  },
  [MyNodeDataTypeEnum.ACTION]: {
    label: "Hành động",
    color: "text-blue-600",
    background: "bg-blue-50",
    icon: <Settings size={22} />,
  },
  [MyNodeDataTypeEnum.CONDITION]: {
    label: "Điều kiện",
    color: "text-violet-600",
    background: "bg-violet-50",
    icon: <GitMerge size={21} />,
  },
}

export const edgeLabelConfig: Record<
  MyEdgeDataTypeEnum,
  {
    label: string
    color: string
    icon: React.ReactElement
  }
> = {
  [MyEdgeDataTypeEnum.TRUE]: {
    label: "Hợp lệ",
    color: "bg-green-100 text-green-700",
    icon: <SkipForward size={16} />,
  },
  [MyEdgeDataTypeEnum.FALSE]: {
    label: "Không hợp lệ",
    color: "bg-red-100 text-red-700",
    icon: <SkipForward size={16} />,
  },
  [MyEdgeDataTypeEnum.CONTINUE]: {
    label: "Tiếp tục",
    color: "bg-blue-100 text-blue-700",
    icon: <SkipForward size={16} />,
  },
}
