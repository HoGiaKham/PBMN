import { Option } from "@/components/common/form"

/** Liệt kê loại thiết bị */
export enum DevicePlatform {
  MOBILE = "mobile",
  DESKTOP = "desktop",
}

export const DEVICE_PLATFORM_OPTIONS: Option<DevicePlatform | "all">[] = [
  { value: "all", label: "Tất cả" },
  { value: DevicePlatform.MOBILE, label: "Di động" },
  { value: DevicePlatform.DESKTOP, label: "Máy tính" },
]
