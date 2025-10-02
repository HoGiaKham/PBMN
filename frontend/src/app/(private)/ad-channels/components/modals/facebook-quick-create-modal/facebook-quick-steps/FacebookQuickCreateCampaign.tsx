"use client"

import { useEffect, useMemo } from "react"
import FacebookCampaignStatusCard from "@/components/common/facebook-components/facebook-campaign/FacebookCampaignStatusCard"
import FacebookObjectiveSelector from "@/components/common/facebook-components/facebook-campaign/FacebookObjectiveSection"
import { BaseTextInput } from "@/components/common/form/BaseTextInput"
import LazySelectDropdown from "@/components/common/form/dropdown/LazySelectDropdown"
import { CampaignStatus } from "@/features/facebook/types"
import { useQuickAds } from "../quick-ads.context"
import { useAdChannels } from "@/app/(private)/ad-channels/provider.ad-channels"
import { useCampaignsInfiniteQuery } from "@/hooks/queries/infinite/useCampaignsQuery"
import { BASE_LABEL_CLASS } from "@/components/common/form"
import clsx from "clsx"

export default function FacebookQuickCreateCampaign() {
  const { form, patchCampaign } = useQuickAds()
  const { selectedAccountId, selectedProviderChannelId } = useAdChannels()

  const { data, fetchNextPage, hasNextPage } = useCampaignsInfiniteQuery(
    {
      internalAccountId: selectedAccountId,
      accountId: selectedProviderChannelId,
      limit: 30,
      fields: "id,name",
    },
    { hardResetWhenParamsMissing: true },
  )

  // Flatten danh sách campaign từ các page
  const campaigns = useMemo(() => {
    if (!data?.pages) return []
    return data.pages.flatMap((p) => p.data)
  }, [data])

  useEffect(() => {
    if (!form?.campaign.id) {
      return
    }
  }, [form?.campaign.id])

  const isActive = form?.campaign.status === CampaignStatus.ACTIVE

  return !form ? null : (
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
      <FacebookObjectiveSelector
        value={form.campaign.objective}
        onChange={(value) => patchCampaign({ objective: value })}
      />
    </section>
  )
}
