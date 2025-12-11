import FacebookAdsetStatusCard from "@/components/common/facebook-components/facebook-adset/FacebookAdsetStatusCard"
import FacebookAdvertiseDestination from "@/components/common/facebook-components/facebook-advertise-destination/FacebookAdvertiseDestination"
import FacebookBudgetScheduleSection from "@/components/common/facebook-components/facebook-budget-schedule/FacebookBudgetScheduleSection"
import FacebookConversionWithPagesSection from "@/components/common/facebook-components/facebook-conversion/FacebookConversionWithPagesSection"
import FacebookTargetingSection from "@/components/common/facebook-components/facebook-target/FacebookTargetSection"
import { BaseTextInput } from "@/components/common/form/BaseTextInput"
import {
  AdsetStatus,
  type CampaignObjective,
  type PlacementPayload,
} from "@/features/facebook/types"
import { type QuickAdsDto } from "@/features/marketing/facebook-ad/dto"
import { useEffect, useMemo } from "react"
import { useQuickAds } from "../quick-ads.context"
import { BASE_LABEL_CLASS } from "@/components/common/form"
import clsx from "clsx"
import LazySelectDropdown from "@/components/common/form/dropdown/LazySelectDropdown"
import { useAdChannels } from "@/app/(private)/ad-channels/provider.ad-channels"
import { useAdsetsInfiniteQuery } from "@/hooks/queries/infinite/useAdsetsQuery"
import { useAdsetDetailQuery } from "@/hooks/queries/useAdsetDetailQuery"

export default function FacebookQuickCreateAdset() {
  const { form } = useQuickAds()
  const objective = form?.campaign.objective
  if (!form || !objective) return null
  return <FacebookQuickCreateAdsetInner form={form} objective={objective} />
}

type InnerProps = {
  form: QuickAdsDto
  objective: CampaignObjective
}

function FacebookQuickCreateAdsetInner({ form, objective }: InnerProps) {
  const { campaign, adset } = form
  const { patchCampaign, patchAdset, selectedPage, setSelectedPage, allowedChannels } =
    useQuickAds()
  const { selectedAccountId, selectedChannelId, selectedProviderChannelId } = useAdChannels()

  const { data: adsetDetail } = useAdsetDetailQuery(adset?.id, {
    internalAccountId: selectedAccountId ?? undefined,
    internalAdChannelId: selectedChannelId ?? undefined,
    accountId: selectedProviderChannelId ?? undefined,
    fields:
      "id,name,status,targeting,optimization_goal,promoted_object,destination_type,campaign_id",
  })

  const { data, fetchNextPage, hasNextPage } = useAdsetsInfiniteQuery(
    {
      internalAccountId: selectedAccountId,
      accountId: selectedProviderChannelId,
      campaignId: campaign.id,
      limit: 30,
      fields: "id,name",
    },
    { hardResetWhenParamsMissing: true },
  )

  useEffect(() => {
    if (campaign?.id) {
      if (adsetDetail?.campaign_id !== campaign?.id) {
        patchAdset({
          id: undefined,
        })
      }
    } else {
      if (!adsetDetail?.campaign_id) return
      patchAdset({
        id: undefined,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaign?.id, patchAdset])

  useEffect(() => {
    if (adsetDetail) {
      patchAdset({
        name: adsetDetail.name,
        status: adsetDetail.status,
        targeting: adsetDetail.targeting,
        optimization_goal: adsetDetail.optimization_goal,
        promoted_object: adsetDetail.promoted_object,
        destination_type: adsetDetail.destination_type,
      })
      patchCampaign({
        id: adsetDetail.campaign_id,
      })
    }
  }, [adsetDetail, patchAdset, patchCampaign])

  // Flatten danh sách adset từ các page
  const adsets = useMemo(() => {
    if (!data?.pages) return []
    return data.pages.flatMap((p) => p.data)
  }, [data])

  const isActive = useMemo(() => form.adset.status === AdsetStatus.ACTIVE, [form.adset.status])
  const isExistingAdset = !!adset?.id

  return (
    <section className="space-y-4">
      <FacebookAdsetStatusCard
        isActive={isActive}
        onToggle={(checked) =>
          patchAdset({ status: checked ? AdsetStatus.ACTIVE : AdsetStatus.PAUSED })
        }
      />

      {/* Dropdown chọn Adset */}
      <div className="w-1/2">
        <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Nhóm quảng cáo</p>
        <LazySelectDropdown
          label="Nhóm quảng cáo"
          options={adsets}
          value={adset.id}
          onChange={(opt) => patchAdset({ id: opt?.id })}
          getLabel={(o) => o.name ?? "Unknown"}
          getValue={(o) => o.id}
          onLoadMore={async () => {
            await fetchNextPage()
            return []
          }}
          hasMore={!!hasNextPage}
          loadingText="Đang tải thêm nhóm quảng cáo..."
          endText="Hết nhóm quảng cáo rồi"
          allowClear
        />
      </div>

      <div className="grid grid-cols-2">
        <BaseTextInput
          label="Tên nhóm quảng cáo"
          required
          value={form.adset.name ?? ""}
          onChange={(v) => patchAdset({ name: v })}
          className="w-full"
        />
      </div>

      <FacebookConversionWithPagesSection
        objective={objective}
        destination={adset.destination_type}
        optimization={adset.optimization_goal}
        promotedPageId={adset.promoted_object?.page_id}
        allowedChannels={allowedChannels}
        selectedPage={selectedPage}
        onChangePage={setSelectedPage}
        onChange={(v) => patchAdset(v)}
        disabled={isExistingAdset}
      />

      <FacebookBudgetScheduleSection
        billingEvent={form.adset.billing_event}
        bidStrategy={form.adset.bid_strategy}
        dailyBudget={form.adset.daily_budget}
        startTime={form.adset.start_time}
        endTime={form.adset.end_time}
        onChange={(patch) => patchAdset(patch)}
        disabled={!!form.adset.id}
      />

      <FacebookTargetingSection
        ageMin={adset.targeting?.age_min}
        ageMax={adset.targeting?.age_max}
        genders={adset.targeting?.genders}
        geoLocations={adset.targeting?.geo_locations}
        excludedGeoLocations={adset.targeting?.excluded_geo_locations}
        onChange={(patch) =>
          patchAdset({
            targeting: {
              ...adset.targeting,
              ...patch,
            },
          })
        }
        disabled={!!adset.id}
      />

      <FacebookAdvertiseDestination
        value={adset.targeting as PlacementPayload}
        onChange={(v) => patchAdset({ targeting: v })}
        disabled={isExistingAdset}
      />
    </section>
  )
}
