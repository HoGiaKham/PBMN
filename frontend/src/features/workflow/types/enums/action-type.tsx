import type { Option } from "@/components/common/form"

export enum ActionWorkflowEnum {
  CREATE_NEW_AD = "create_new_ad",
  PAUSE_AD = "pause_ad",
}

export const actionOptions: Option<ActionWorkflowEnum>[] = [
  { label: "Tạo quảng cáo mới", value: ActionWorkflowEnum.CREATE_NEW_AD },
  { label: "Tạm dừng quảng cáo", value: ActionWorkflowEnum.PAUSE_AD },
]

export const actionWorkflowConfig: Record<
  ActionWorkflowEnum,
  {
    label: string
    color: string
    background: string
  }
> = {
  [ActionWorkflowEnum.CREATE_NEW_AD]: {
    label: "Tạo quảng cáo mới",
    color: "text-blue-800",
    background: "bg-blue-50",
  },
  [ActionWorkflowEnum.PAUSE_AD]: {
    label: "Tạm dừng quảng cáo",
    color: "text-yellow-800",
    background: "bg-blue-50",
  },
}
