import type { Option } from "@/components/common/form"
import {
  AdCreationMode,
  ChannelWebhookStatusEnum,
  ColumnFormatEnum,
  DataSourceEnum,
} from "../enums"

export const creationOptions: Option<AdCreationMode>[] = [
  { value: AdCreationMode.CREATE_NEW, label: "Tạo quảng cáo" },
  { value: AdCreationMode.USE_EXISTING_POST, label: "Sử dụng bài viết có sẵn" },
]

export const COLUMN_FORMAT_LABELS: Record<ColumnFormatEnum, string> = {
  [ColumnFormatEnum.TEXT]: "Văn bản",
  [ColumnFormatEnum.NUMBER]: "Số",
  [ColumnFormatEnum.MONEY]: "Tiền tệ",
  [ColumnFormatEnum.PERCENT]: "Phần trăm",
  [ColumnFormatEnum.DATE]: "Ngày",
  [ColumnFormatEnum.ENUM]: "Liệt kê",
}

export const DATA_SOURCE_OPTIONS: Option<DataSourceEnum>[] = [
  { value: DataSourceEnum.CAMPAIGNS, label: "Chiến dịch" },
  { value: DataSourceEnum.ADSETS, label: "Nhóm quảng cáo" },
  { value: DataSourceEnum.ADS, label: "Quảng cáo" },
  { value: DataSourceEnum.INSIGHTS, label: "Chỉ số (insights)" },
  { value: DataSourceEnum.INSIGHTS_ACTIONS, label: "Chỉ số (actions)" },
]

export const CHANNEL_WEBHOOK_STATUS_LABELS: Record<ChannelWebhookStatusEnum, string> = {
  [ChannelWebhookStatusEnum.ACTIVE]: "Đang hoạt động",
  [ChannelWebhookStatusEnum.INACTIVE]: "Chưa kích hoạt",
  [ChannelWebhookStatusEnum.ERROR]: "Lỗi kết nối",
  [ChannelWebhookStatusEnum.UNKNOWN]: "Không xác định",
}
