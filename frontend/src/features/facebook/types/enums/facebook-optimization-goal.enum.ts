import { CampaignObjective } from "../facebook-campaign-objective.type"
import { DestinationType } from "../facebook-destination-type.type"

/** Mục tiêu tối ưu hoá ở cấp adset */
export enum OptimizationGoal {
  NONE = "NONE",
  IMPRESSIONS = "IMPRESSIONS",
  REACH = "REACH",
  LINK_CLICKS = "LINK_CLICKS",
  LANDING_PAGE_VIEWS = "LANDING_PAGE_VIEWS",
  LEAD_GENERATION = "LEAD_GENERATION",
  OFFSITE_CONVERSIONS = "OFFSITE_CONVERSIONS",
  CONVERSATIONS = "CONVERSATIONS",
  APP_INSTALLS = "APP_INSTALLS",
  TWO_SECOND_CONTINUOUS_VIDEO_VIEWS = "TWO_SECOND_CONTINUOUS_VIDEO_VIEWS",
  THRUPLAY = "THRUPLAY",
  POST_ENGAGEMENT = "POST_ENGAGEMENT",
  PAGE_LIKES = "PAGE_LIKES",
  EVENT_RESPONSES = "EVENT_RESPONSES",
  MESSAGING_PURCHASE_CONVERSION = "MESSAGING_PURCHASE_CONVERSION",
}

export interface DestinationOptimization {
  value: OptimizationGoal
  label: string
  hasPage: boolean
}

export const OUTCOME_DESTINATION_OPTIMIZATION: Record<
  CampaignObjective,
  Partial<Record<DestinationType, DestinationOptimization[]>>
> = {
  [CampaignObjective.OUTCOME_ENGAGEMENT]: {
    [DestinationType.MESSENGER]: [
      {
        value: OptimizationGoal.MESSAGING_PURCHASE_CONVERSION,
        label: "Tối đa hóa số lượt mua qua tin nhắn",
        hasPage: true,
      },
      {
        value: OptimizationGoal.CONVERSATIONS,
        label: "Tối đa hóa số cuộc trò chuyện",
        hasPage: true,
      },
      {
        value: OptimizationGoal.LINK_CLICKS,
        label: "Tối đa hóa số lượt click vào liên kết",
        hasPage: true,
      },
    ],
    [DestinationType.ON_PAGE]: [
      {
        value: OptimizationGoal.PAGE_LIKES,
        label: "Tối đa hóa số lượt thích trang",
        hasPage: true,
      },
    ],
    [DestinationType.ON_POST]: [
      {
        value: OptimizationGoal.POST_ENGAGEMENT,
        label: "Tối đa hóa lượt tương tác với bài viết",
        hasPage: false,
      },
      {
        value: OptimizationGoal.REACH,
        label: "Tối đa hóa số người tiếp cận hàng ngày",
        hasPage: false,
      },
      {
        value: OptimizationGoal.IMPRESSIONS,
        label: "TỐi đa hóa số lượt hiển thị",
        hasPage: false,
      },
    ],
    [DestinationType.ON_VIDEO]: [
      {
        value: OptimizationGoal.TWO_SECOND_CONTINUOUS_VIDEO_VIEWS,
        label: "Tối đa hóa số lượt phát video liên tục trong tối thiểu 2 giây",
        hasPage: false,
      },
      {
        value: OptimizationGoal.THRUPLAY,
        label: "Tối đa hóa số lượt xem ThruPlay",
        hasPage: false,
      },
    ],
    [DestinationType.ON_EVENT]: [
      {
        value: OptimizationGoal.EVENT_RESPONSES,
        label: "Tối đa hóa số lượt phản hồi sự kiện",
        hasPage: false,
      },
      {
        value: OptimizationGoal.POST_ENGAGEMENT,
        label: "Tối đa hóa lượt tương tác bài viết",
        hasPage: false,
      },
      {
        value: OptimizationGoal.REACH,
        label: "Tối đa hóa số người tiếp cận hàng ngày",
        hasPage: false,
      },
      {
        value: OptimizationGoal.IMPRESSIONS,
        label: "Tối đa hóa số lượt hiển thị",
        hasPage: false,
      },
    ],
  },

  [CampaignObjective.OUTCOME_TRAFFIC]: {
    [DestinationType.ON_PAGE]: [
      {
        value: OptimizationGoal.LINK_CLICKS,
        label: "Tối đa hóa số lượt nhấp liên kết",
        hasPage: true,
      },
      {
        value: OptimizationGoal.LANDING_PAGE_VIEWS,
        label: "Tối đa hóa số lượt xem trang đích",
        hasPage: true,
      },
    ],
    [DestinationType.ON_POST]: [
      {
        value: OptimizationGoal.LINK_CLICKS,
        label: "Tối đa hóa số lượt nhấp liên kết trong bài viết",
        hasPage: false,
      },
      {
        value: OptimizationGoal.REACH,
        label: "Tối đa hóa số người tiếp cận hàng ngày",
        hasPage: false,
      },
      {
        value: OptimizationGoal.IMPRESSIONS,
        label: "Tối đa hóa số lượt hiển thị",
        hasPage: false,
      },
    ],
    [DestinationType.ON_VIDEO]: [
      {
        value: OptimizationGoal.LINK_CLICKS,
        label: "Tối đa hóa số lượt click vào liên kết trên video",
        hasPage: false,
      },
    ],
    [DestinationType.MESSENGER]: [
      {
        value: OptimizationGoal.LINK_CLICKS,
        label: "Tối đa hóa số lượt click trong tin nhắn",
        hasPage: true,
      },
    ],
  },

  [CampaignObjective.OUTCOME_AWARENESS]: {},

  [CampaignObjective.OUTCOME_LEADS]: {},

  [CampaignObjective.OUTCOME_APP_PROMOTION]: {},

  [CampaignObjective.OUTCOME_SALES]: {},
}
