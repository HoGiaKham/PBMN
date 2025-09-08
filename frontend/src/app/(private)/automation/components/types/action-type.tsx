import { Option } from "@/components/common/form"

export type ActionWorkflow = "create_ad_new" | "pause"

export const actionOptions: Option<ActionWorkflow>[] = [
  { label: "Tạo quảng cáo mới", value: "create_ad_new" },
  { label: "Tạm dừng", value: "pause" },
]
