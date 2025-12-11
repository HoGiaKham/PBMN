import type { FacebookInsight, FacebookResponse } from "@/features/facebook/types"
import { httpRequest } from "@/lib/server"
import type { GetFacebookInsightsParams } from "../dto"

export async function getFacebookInsights(
  params: GetFacebookInsightsParams,
): Promise<FacebookResponse<FacebookInsight>> {
  return await httpRequest("/facebook/insights", { method: "POST", body: params })
}

export function getCampaignInsights(p: Omit<GetFacebookInsightsParams, "level">) {
  return getFacebookInsights({ ...p, level: "campaign" })
}
export function getAdsetInsights(p: Omit<GetFacebookInsightsParams, "level">) {
  return getFacebookInsights({ ...p, level: "adset" })
}
export function getAdInsights(p: Omit<GetFacebookInsightsParams, "level">) {
  return getFacebookInsights({ ...p, level: "ad" })
}
