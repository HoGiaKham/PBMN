"use client"

import { useAdChannels } from "@/app/(private)/ad-channels/provider.ad-channels"
import FacebookCampaignStatusCard from "@/components/common/facebook-components/facebook-campaign/FacebookCampaignStatusCard"
import FacebookObjectiveSection from "@/components/common/facebook-components/facebook-campaign/FacebookObjectiveSection"
import { BASE_LABEL_CLASS } from "@/components/common/form"
import { BaseTextInput } from "@/components/common/form/BaseTextInput"
import LazySelectDropdown from "@/components/common/form/dropdown/LazySelectDropdown"
import { CampaignStatus } from "@/features/facebook/types"
import { useCampaignsInfiniteQuery } from "@/hooks/queries/infinite/useCampaignsQuery"
import { useCampaignDetailQuery } from "@/hooks/queries/useCampaignDetailQuery"
import clsx from "clsx"
import { useEffect, useMemo } from "react"
import { useQuickAds } from "../quick-ads.context"
import type { QuickAdsDto } from "@/features/marketing/facebook-ad/dto"

export default function FacebookQuickCreateCampaign() {
  const { form } = useQuickAds()
  if (!form) return null
  return <FacebookQuickCreateCampaignInner form={form} />
}

type InnerProps = {
  form: QuickAdsDto
}

function FacebookQuickCreateCampaignInner({ form }: InnerProps) {
  const { campaign } = form
  const { patchCampaign, patchAdset, patchAd } = useQuickAds()
  const { selectedAccountId, selectedChannelId, selectedProviderChannelId } = useAdChannels()

  // ✅ Hook lấy chi tiết campaign khi campaignId thay đổi
  const { data: campaignDetail } = useCampaignDetailQuery(campaign.id, {
    internalAccountId: selectedAccountId ?? undefined,
    internalAdChannelId: selectedChannelId ?? undefined,
    accountId: selectedProviderChannelId ?? undefined,
    fields: "id,name,objective,status",
  })

  // ✅ Khi campaignDetail về, patch lại form
  useEffect(() => {
    if (campaignDetail) {
      patchCampaign({
        name: campaignDetail.name,
        objective: campaignDetail.objective,
        status: campaignDetail.status,
      })
    }
  }, [campaignDetail, patchCampaign, patchAdset, patchAd])

  // ✅ Hook dropdown load campaigns
  const { data, fetchNextPage, hasNextPage } = useCampaignsInfiniteQuery(
    {
      internalAccountId: selectedAccountId ?? undefined,
      accountId: selectedProviderChannelId ?? undefined,
      limit: 30,
      fields: "id,name",
    },
    { hardResetWhenParamsMissing: true },
  )

  const campaigns = useMemo(() => {
    if (!data?.pages) return []
    return data.pages.flatMap((p) => p.data)
  }, [data])

  const isActive = campaign.status === CampaignStatus.ACTIVE
  const isExistingCampaign = !!campaign.id // ✅ xác định đang chọn campaign có sẵn

  return (
    <section className="space-y-4">
      {/* Trạng thái Campaign */}
      <FacebookCampaignStatusCard
        isActive={isActive}
        onToggle={(checked) =>
          patchCampaign({
            status: checked ? CampaignStatus.ACTIVE : CampaignStatus.PAUSED,
          })
        }
      />

      {/* Dropdown chọn Campaign */}
      <div className="w-1/2">
        <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Chiến dịch</p>
        <LazySelectDropdown
          label="Chiến dịch"
          options={campaigns}
          value={form.campaign.id}
          onChange={(opt) => patchCampaign({ id: opt?.id ?? undefined })}
          getLabel={(o) => o.name ?? "Unknown"}
          getValue={(o) => o.id}
          onLoadMore={async () => {
            await fetchNextPage()
            return []
          }}
          hasMore={!!hasNextPage}
          loadingText="Đang tải thêm chiến dịch..."
          endText="Hết chiến dịch rồi"
          allowClear={true}
        />
      </div>

      {/* Tên Campaign */}
      <div className="w-1/2">
        <BaseTextInput
          label="Tên chiến dịch"
          required
          value={form.campaign.name ?? ""}
          onChange={(v) => patchCampaign({ name: v })}
        />
      </div>

      {/* Mục tiêu Campaign */}
      <FacebookObjectiveSection
        value={form.campaign.objective}
        onChange={(value) => patchCampaign({ objective: value })}
        disabled={isExistingCampaign} // ✅ disable khi đã chọn campaign có sẵn
      />
    </section>
  )
}
