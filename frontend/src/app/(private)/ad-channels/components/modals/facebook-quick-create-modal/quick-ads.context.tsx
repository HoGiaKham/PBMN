"use client"

import { useAdChannels } from "@/app/(private)/ad-channels/provider.ad-channels"
import type { AllowedChannelDto } from "@/features/channel/dto/allowed-channel.dto"
import {
  AdsetStatus,
  AdStatus,
  BidStrategy,
  BillingEvent,
  CampaignObjective,
  CampaignStatus,
  FacebookCallToActionType,
  OptimizationGoal,
  type FacebookCampaign,
} from "@/features/facebook/types"
import type { QuickAdsDto } from "@/features/marketing/facebook-ad/dto"
import { useAllowedChannelsQuery } from "@/hooks/queries/useChannelsQuery"
import { formatDate } from "@/lib/server"
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"

type Ctx = {
  form: QuickAdsDto | null
  setForm: React.Dispatch<React.SetStateAction<QuickAdsDto | null>>

  // patch tổng (dàn phẳng)
  patch: (p: Partial<QuickAdsDto>) => void

  // patch theo khối
  patchCampaign: (p: Partial<FacebookCampaign>) => void
  patchAdset: (p: Partial<QuickAdsDto["adset"]>) => void
  patchAd: (p: Partial<QuickAdsDto["ad"]>) => void

  reset: (next: QuickAdsDto | null) => void

  selectedPage: AllowedChannelDto | null
  setSelectedPage: React.Dispatch<React.SetStateAction<AllowedChannelDto | null>>

  allowedChannels: AllowedChannelDto[]
  channelsLoading: boolean
  channelsError: unknown
}

const QuickAdsContext = createContext<Ctx | undefined>(undefined)

export function QuickAdsProvider({ children }: { children: React.ReactNode }) {
  const { selectedChannelId, selectedAccountId, accounts } = useAdChannels()

  // ------- states đưa vào context -------
  const [form, setForm] = useState<QuickAdsDto | null>(null)
  const [selectedPage, setSelectedPage] = useState<AllowedChannelDto | null>(null)

  const {
    data: allowedChannels = [],
    isLoading: channelsLoading = false,
    error: channelsError,
  } = useAllowedChannelsQuery({ accountId: selectedAccountId, adChannelId: selectedChannelId })

  // patch tổng (dàn phẳng trực tiếp trên root của form)
  const patch = useCallback(
    (p: Partial<QuickAdsDto>) => setForm((f) => (f ? { ...f, ...p } : f)),
    [],
  )

  // patch campaign: hỗ trợ cả campaign.* (nested) và các field top-level như campaignName, campaignObjective
  const patchCampaign = useCallback(
    (p: Partial<FacebookCampaign>) =>
      setForm((f) => {
        if (!f) return f
        const { campaignName, campaignObjective, ...campaignPatch } = p as any
        return {
          ...f,
          campaign: { ...f.campaign, ...campaignPatch },
          ...(campaignName !== undefined ? { campaignName } : {}),
          ...(campaignObjective !== undefined ? { campaignObjective } : {}),
        }
      }),
    [],
  )

  // patch adset (nested)
  const patchAdset = useCallback(
    (p: Partial<QuickAdsDto["adset"]>) =>
      setForm((f) => (f ? { ...f, adset: { ...f.adset, ...p } } : f)),
    [],
  )

  // patch ad (nested)
  const patchAd = useCallback(
    (p: Partial<QuickAdsDto["ad"]>) => setForm((f) => (f ? { ...f, ad: { ...f.ad, ...p } } : f)),
    [],
  )

  const reset = useCallback((next: QuickAdsDto | null) => setForm(next), [])

  useEffect(() => {
    if (!selectedChannelId) {
      setForm(null)
      setSelectedPage(null)
      return
    }

    let index = -1
    const account = accounts?.find((acc) => {
      index = acc.accountAdChannels.findIndex((aac) => aac.adChannelId === selectedChannelId)
      return index !== -1
    })

    const channel = account?.accountAdChannels[index]
    const adAccountId = channel?.adChannel?.adProviderId

    if (!adAccountId || !channel || !account) {
      setForm(null)
      setSelectedPage(null)
      return
    }

    setForm((prev) => {
      if (
        prev &&
        prev.internalAdChannelId === selectedChannelId &&
        prev.adAccountId === adAccountId
      )
        return prev

      const date = formatDate(new Date())
      const result: QuickAdsDto = {
        /** meta */
        internalAccountId: account.id,
        internalAdChannelId: channel.adChannelId,
        adAccountId: adAccountId,

        /** Chiến dịch */
        campaign: {
          name: `Chiến dịch mới ${date}`,
          status: CampaignStatus.ACTIVE,
          objective: CampaignObjective.OUTCOME_ENGAGEMENT,
        },

        /** Nhóm quảng cáo */
        adset: {
          name: `Nhóm quảng cáo mới ${date}`,
          status: AdsetStatus.ACTIVE,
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
        },

        /** Quảng cáo */
        ad: {
          name: `Quảng cáo mới ${date}`,
          status: AdStatus.ACTIVE,
          creative: {
            object_story_spec: {},
          },
          callToAction: {
            type: FacebookCallToActionType.MESSAGE_PAGE,
            value: { app_destination: "MESSENGER" },
          },
        },
      }
      return result
    })
  }, [selectedChannelId, accounts])

  const value = useMemo<Ctx>(
    () => ({
      form,
      setForm,
      patch,
      patchCampaign,
      patchAdset,
      patchAd,
      reset,
      selectedPage,
      setSelectedPage,
      allowedChannels,
      channelsLoading,
      channelsError,
    }),
    [
      form,
      setForm,
      patch,
      patchCampaign,
      patchAdset,
      patchAd,
      reset,
      selectedPage,
      setSelectedPage,
      allowedChannels,
      channelsLoading,
      channelsError,
    ],
  )

  return <QuickAdsContext.Provider value={value}>{children}</QuickAdsContext.Provider>
}

export function useQuickAds() {
  const ctx = useContext(QuickAdsContext)
  if (!ctx) throw new Error("useQuickAds must be used within QuickAdsProvider")
  return ctx
}
