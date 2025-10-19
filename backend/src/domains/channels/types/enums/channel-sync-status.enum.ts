export enum ChannelSyncStatusEnum {
  PENDING = "PENDING", // Chưa bắt đầu đồng bộ
  SYNCING = "SYNCING", // Đang đồng bộ
  SUCCESS = "SUCCESS", // Đồng bộ thành công
  FAILED = "FAILED", // Đồng bộ thất bại
}

export const ChannelSyncStatusLabel: Record<ChannelSyncStatusEnum, string> = {
  [ChannelSyncStatusEnum.PENDING]: "Chờ đồng bộ",
  [ChannelSyncStatusEnum.SYNCING]: "Đang đồng bộ",
  [ChannelSyncStatusEnum.SUCCESS]: "Đã đồng bộ",
  [ChannelSyncStatusEnum.FAILED]: "Đồng bộ thất bại",
};

