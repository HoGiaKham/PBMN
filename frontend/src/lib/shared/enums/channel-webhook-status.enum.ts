export enum ChannelWebhookStatusEnum {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
  ERROR = "ERROR",
  UNKNOWN = "UNKNOWN",
}

export const ChannelWebhookStatusLabel: Record<ChannelWebhookStatusEnum, string> = {
  [ChannelWebhookStatusEnum.ACTIVE]: "Đang hoạt động",
  [ChannelWebhookStatusEnum.INACTIVE]: "Chưa kích hoạt",
  [ChannelWebhookStatusEnum.ERROR]: "Lỗi kết nối",
  [ChannelWebhookStatusEnum.UNKNOWN]: "Không xác định",
}

