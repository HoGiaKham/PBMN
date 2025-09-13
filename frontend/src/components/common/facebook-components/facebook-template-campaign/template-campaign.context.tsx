"use client"

import {
  AdsetStatus,
  AdStatus,
  BidStrategy,
  BillingEvent,
  CampaignObjective,
  CampaignStatus,
  FacebookCampaign,
  FacebookAdset,
  FacebookAd,
  OptimizationGoal,
} from "@/features/facebook/types"
import { formatDate } from "@/lib/server"
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"

type Ctx = {
  campaign: FacebookCampaign | null
  setCampaign: React.Dispatch<React.SetStateAction<FacebookCampaign | null>>
  patchCampaign: (p: Partial<FacebookCampaign>) => void
  resetCampaign: (next: FacebookCampaign | null) => void

  adset: FacebookAdset | null
  setAdset: React.Dispatch<React.SetStateAction<FacebookAdset | null>>
  patchAdset: (p: Partial<FacebookAdset>) => void
  resetAdset: (next: FacebookAdset | null) => void

  ad: FacebookAd | null
  setAd: React.Dispatch<React.SetStateAction<FacebookAd | null>>
  patchAd: (p: Partial<FacebookAd>) => void
  resetAd: (next: FacebookAd | null) => void
}

const TemplateCampaignContext = createContext<Ctx | undefined>(undefined)

export function TemplateCampaignProvider({ children }: { children: React.ReactNode }) {
  const [campaign, setCampaign] = useState<FacebookCampaign | null>(null)
  const [adset, setAdset] = useState<FacebookAdset | null>(null)
  const [ad, setAd] = useState<FacebookAd | null>(null)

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

  const resetCampaign = useCallback((next: FacebookCampaign | null) => setCampaign(next), [])
  const resetAdset = useCallback((next: FacebookAdset | null) => setAdset(next), [])
  const resetAd = useCallback((next: FacebookAd | null) => setAd(next), [])

  // init default
  useEffect(() => {
    const date = formatDate(new Date())

    setCampaign({
      name: `Chiến dịch mới ${date}`,
      status: CampaignStatus.PAUSED,
      objective: CampaignObjective.OUTCOME_ENGAGEMENT,
    })

    setAdset({
      name: `Nhóm quảng cáo mới ${date}`,
      status: AdsetStatus.PAUSED,
      billing_event: BillingEvent.IMPRESSIONS,
      bid_strategy: BidStrategy.LOWEST_COST_WITHOUT_CAP,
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

    setAd({
      name: `Quảng cáo mới ${date}`,
      status: AdStatus.PAUSED,
      creative: {
        object_story_spec: {},
      },
    })
  }, [])

  const value = useMemo<Ctx>(
    () => ({
      campaign,
      setCampaign,
      patchCampaign,
      resetCampaign,

      adset,
      setAdset,
      patchAdset,
      resetAdset,

      ad,
      setAd,
      patchAd,
      resetAd,
    }),
    [campaign, adset, ad, patchCampaign, patchAdset, patchAd, resetCampaign, resetAdset, resetAd],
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
