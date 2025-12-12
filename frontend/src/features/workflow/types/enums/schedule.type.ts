import type { Option } from "@/components/common/form"

export enum ScheduleType {
  RUN_IMMEDIATELY = "RUN_IMMEDIATELY", // chạy ngay khi có trigger
  DAILY = "DAILY", // chạy hàng ngày
  WEEKLY = "WEEKLY", // chạy hàng tuần
  MONTHLY = "MONTHLY", // chạy hàng tháng
}

export const ScheduleOptions: Option<ScheduleType>[] = [
  { label: "Chạy ngay (thường xuyên)", value: ScheduleType.RUN_IMMEDIATELY },
  { label: "Chạy hàng ngày", value: ScheduleType.DAILY },
  { label: "Chạy hàng tuần", value: ScheduleType.WEEKLY },
  { label: "Chạy hàng tháng", value: ScheduleType.MONTHLY },
]

export const ScheduleConfig: Record<
  ScheduleType,
  {
    label: string
    description: string
    color: string
    background: string
  }
> = {
  [ScheduleType.RUN_IMMEDIATELY]: {
    label: "Chạy ngay (thường xuyên)",
    description: "Workflow chạy ngay lập tức mỗi khi có trigger phù hợp",
    color: "text-green-800",
    background: "bg-green-50",
  },
  [ScheduleType.DAILY]: {
    label: "Chạy hàng ngày",
    description: "Workflow sẽ chạy hằng ngày theo giờ bạn cài đặt",
    color: "text-blue-800",
    background: "bg-blue-50",
  },
  [ScheduleType.WEEKLY]: {
    label: "Chạy hàng tuần",
    description: "Workflow sẽ chạy mỗi tuần (chọn ngày trong tuần và giờ cụ thể)",
    color: "text-purple-800",
    background: "bg-purple-50",
  },
  [ScheduleType.MONTHLY]: {
    label: "Chạy hàng tháng",
    description: "Workflow sẽ chạy theo ngày trong tháng và giờ bạn cài đặt",
    color: "text-orange-800",
    background: "bg-orange-50",
  },
}
