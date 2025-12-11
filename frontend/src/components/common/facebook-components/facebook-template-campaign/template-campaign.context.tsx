"use client"

import type { FacebookAd, FacebookAdset, FacebookCampaign } from "@/features/facebook/types"
import {
  AdsetStatus,
  AdStatus,
  BidStrategy,
  BillingEvent,
  CampaignObjective,
  CampaignStatus,
  DestinationType,
  FacebookCallToActionType,
  OptimizationGoal,
} from "@/features/facebook/types"
import { createContext, useCallback, useContext, useMemo, useState } from "react"

type Ctx = {
  campaign: FacebookCampaign | null
  setCampaign: React.Dispatch<React.SetStateAction<FacebookCampaign | null>>
  patchCampaign: (p: Partial<FacebookCampaign>) => void

  adset: FacebookAdset | null
  setAdset: React.Dispatch<React.SetStateAction<FacebookAdset | null>>
  patchAdset: (p: Partial<FacebookAdset>) => void

  ad: FacebookAd | null
  setAd: React.Dispatch<React.SetStateAction<FacebookAd | null>>
  patchAd: (p: Partial<FacebookAd>) => void
}

const TemplateCampaignContext = createContext<Ctx | undefined>(undefined)

export function TemplateCampaignProvider({ children }: { children: React.ReactNode }) {
  const [campaign, setCampaign] = useState<FacebookCampaign | null>({
    status: CampaignStatus.PAUSED,
    objective: CampaignObjective.OUTCOME_ENGAGEMENT,
  })

  const [adset, setAdset] = useState<FacebookAdset | null>({
    status: AdsetStatus.PAUSED,
    billing_event: BillingEvent.IMPRESSIONS,
    bid_strategy: BidStrategy.LOWEST_COST_WITHOUT_CAP,
    destination_type: DestinationType.MESSENGER,
    optimization_goal: OptimizationGoal.MESSAGING_PURCHASE_CONVERSION,
    daily_budget: "400000",
    targeting: {
      age_min: 18,
      age_max: 65,
      genders: [1, 2],
      geo_locations: {
        countries: ["VN"],
        cities: [],
        regions: [],
      },
      targeting_automation: { advantage_audience: 0 },
    },
  })

  const [ad, setAd] = useState<FacebookAd | null>({
    status: AdStatus.PAUSED,
    creative: {
      object_story_spec: {},
    },
    callToAction: {
      type: FacebookCallToActionType.MESSAGE_PAGE,
      value: { app_destination: "MESSENGER" },
    },
  })

  // patch
  const patchCampaign = useCallback(
    (p: Partial<FacebookCampaign>) => setCampaign((prev) => (prev ? { ...prev, ...p } : prev)),
    [],
  )

  const patchAdset = useCallback(
    (p: Partial<FacebookAdset>) => setAdset((prev) => (prev ? { ...prev, ...p } : prev)),
    [],
  )

  const patchAd = useCallback(
    (p: Partial<FacebookAd>) => setAd((prev) => (prev ? { ...prev, ...p } : prev)),
    [],
  )

  const value = useMemo<Ctx>(
    () => ({
      campaign,
      setCampaign,
      patchCampaign,

      adset,
      setAdset,
      patchAdset,

      ad,
      setAd,
      patchAd,
    }),
    [campaign, adset, ad, patchCampaign, patchAdset, patchAd],
  )

  return (
    <TemplateCampaignContext.Provider value={value}>{children}</TemplateCampaignContext.Provider>
  )
}

export function useTemplateCampaign() {
  const ctx = useContext(TemplateCampaignContext)
  if (!ctx) throw new Error("useTemplateCampaign must be used within TemplateCampaignProvider")
  return ctx
}
