export enum ChannelWebhookStatusEnum {
  ACTIVE = "active",
  INACTIVE = "inactive",
  ERROR = "error",
}

export const ChannelWebhookStatusLabel: Record<ChannelWebhookStatusEnum, string> = {
  [ChannelWebhookStatusEnum.ACTIVE]: "Đang hoạt động",
  [ChannelWebhookStatusEnum.INACTIVE]: "Chưa kích hoạt",
  [ChannelWebhookStatusEnum.ERROR]: "Lỗi kết nối",
}
