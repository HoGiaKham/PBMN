/**
 * Channel webhook status enum
 * 
 * @example
 * ```ts
 * import { ChannelWebhookStatusEnum } from "@/features/facebook/services/facebook-service"
 * 
 * // Use in switch case
 * switch (status) {
 *   case ChannelWebhookStatusEnum.ACTIVE:
 *     return "Hoạt động"
 *   case ChannelWebhookStatusEnum.INACTIVE:
 *     return "Không hoạt động"
 * }
 * 
 * // Use in comparison
 * const isActive = webhookStatus === ChannelWebhookStatusEnum.ACTIVE
 * ```
 */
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
