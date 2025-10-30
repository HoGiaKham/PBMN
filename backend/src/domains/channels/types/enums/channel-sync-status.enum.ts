export enum ChannelSyncStatusEnum {
  PENDING = "PENDING", // Chưa bắt đầu đồng bộ
  SYNCING = "SYNCING", // Đang đồng bộ
  SUCCESS = "SUCCESS", // Đồng bộ thành công
  FAILED = "FAILED", // Đồng bộ thất bại hoàn toàn
  PARTIAL_ERROR = "PARTIAL_ERROR", // Đồng bộ một phần (có lỗi nhưng vẫn sync được một số conversation)
}

export const ChannelSyncStatusLabel: Record<ChannelSyncStatusEnum, string> = {
  [ChannelSyncStatusEnum.PENDING]: "Chờ đồng bộ",
  [ChannelSyncStatusEnum.SYNCING]: "Đang đồng bộ",
  [ChannelSyncStatusEnum.SUCCESS]: "Đã đồng bộ",
  [ChannelSyncStatusEnum.FAILED]: "Đồng bộ thất bại",
  [ChannelSyncStatusEnum.PARTIAL_ERROR]: "Đồng bộ một phần",
};

