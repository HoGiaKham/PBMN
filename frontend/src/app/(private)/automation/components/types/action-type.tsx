import { Option } from "@/components/common/form"

export enum ActionWorkflowEnum {
  CREATE_NEW_AD = "create_new_ad",
  PAUSE_AD = "pause_ad",
}

export const actionOptions: Option<ActionWorkflowEnum>[] = [
  { label: "Tạo quảng cáo mới", value: ActionWorkflowEnum.CREATE_NEW_AD },
  { label: "Tạm dừng quảng cáo", value: ActionWorkflowEnum.PAUSE_AD },
]
