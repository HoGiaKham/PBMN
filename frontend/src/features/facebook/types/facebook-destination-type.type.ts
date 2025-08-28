import { CampaignObjective } from "./facebook-campaign-objective.type"

/** Danh mục vị trí chuyển đổi (Hiện tại chỉ có của OUTCOME_ENGAGEMENT) */
export enum DestinationType {
  ON_POST = "ON_POST",
  ON_PAGE = "ON_PAGE",
  ON_EVENT = "ON_EVENT",
  ON_VIDEO = "ON_VIDEO",
  MESSENGER = "MESSENGER",
}

export const OUTCOME_DESTINATION_OPTIONS: Record<
  CampaignObjective,
  { value: DestinationType; label: string }[]
> = {
  [CampaignObjective.OUTCOME_ENGAGEMENT]: [
    { value: DestinationType.MESSENGER, label: "Tin nhắn (Messenger)" },
    { value: DestinationType.ON_PAGE, label: "Trang Facebook" },
    { value: DestinationType.ON_POST, label: "Bài viết" },
    { value: DestinationType.ON_VIDEO, label: "Lượt xem video" },
    { value: DestinationType.ON_EVENT, label: "Lượt phản hồi sự kiện" },
  ],
  [CampaignObjective.OUTCOME_TRAFFIC]: [
    { value: DestinationType.ON_POST, label: "Bài viết" },
    { value: DestinationType.ON_VIDEO, label: "Lượt xem video" },
    { value: DestinationType.ON_PAGE, label: "Trang Facebook" },
    { value: DestinationType.MESSENGER, label: "Tin nhắn (Messenger)" },
  ],
  [CampaignObjective.OUTCOME_AWARENESS]: [],
  [CampaignObjective.OUTCOME_LEADS]: [],
  [CampaignObjective.OUTCOME_APP_PROMOTION]: [],
  [CampaignObjective.OUTCOME_SALES]: [],
}

export const DESTINATION_TYPE_LABELS: Record<DestinationType, string> = {
  [DestinationType.ON_POST]: "Trên bài viết",
  [DestinationType.ON_PAGE]: "Trên Trang",
  [DestinationType.ON_EVENT]: "Trên sự kiện",
  [DestinationType.ON_VIDEO]: "Trên video",
  [DestinationType.MESSENGER]: "Tin nhắn (Messenger/IG/WhatsApp)",
}
