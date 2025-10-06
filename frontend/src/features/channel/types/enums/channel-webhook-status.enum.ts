export enum ChannelWebhookStatusEnum {
  ACTIVE = "active",
  INACTIVE = "inactive",
  ERROR = "error",
  UNKNOWN = "unknown",
}

export const ChannelWebhookStatusLabel: Record<ChannelWebhookStatusEnum, string> = {
  [ChannelWebhookStatusEnum.ACTIVE]: "Đang hoạt động",
  [ChannelWebhookStatusEnum.INACTIVE]: "Chưa kích hoạt",
  [ChannelWebhookStatusEnum.ERROR]: "Lỗi kết nối",
  [ChannelWebhookStatusEnum.UNKNOWN]: "Không xác định",
}
