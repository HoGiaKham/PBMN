import { type FacebookCampaign, CampaignStatus } from "@/features/facebook/types"
import { DataSourceEnum, TableConfigSourceEnum } from "@/features/table-config/types"
import { useCampaignsInfiniteQuery } from "@/hooks/queries/infinite/useCampaignsQuery"
import { buildFacebookFieldsFromActiveConfig } from "@/lib/server/buildFacebookFieldsFromMetas"
import { useEffect, useMemo, useState, useCallback } from "react"
import { useActiveTableConfig } from "../../provider.active-config"
import { useAdChannels } from "../../provider.ad-channels"
import CampaignTable from "../tables/campaign/CampaignTable"
import { updateCampaignStatus } from "@/features/marketing/facebook-campaign/services/facebook-campaign.service"

type Props = {
  onView: (row: FacebookCampaign) => void
}

export default function FacebookCampaignTab({ onView }: Props) {
  const {
    accounts,
    selectedAccountId,
    selectedChannelId,
    selectedProviderChannelId,
    goToTabWithQueryChanges,
    refreshTick,
  } = useAdChannels()
  const { activeConfig } = useActiveTableConfig()

  const fields = useMemo(() => {
    if (!activeConfig || activeConfig.source != TableConfigSourceEnum.CAMPAIGNS) return undefined

    return buildFacebookFieldsFromActiveConfig(activeConfig, {
      defaultFields: ["id", "name", "status"],
      includeSources: [DataSourceEnum.INSIGHTS, DataSourceEnum.CAMPAIGNS],
    })
  }, [activeConfig])

  const { internalAccountId, accountId } = useMemo(() => {
    if (!accounts || !selectedChannelId) return { internalAccountId: null, accountId: null }
    const acc = accounts.find((a) => a.id === selectedAccountId)
    const pivot = acc?.accountAdChannels?.find(
      (x) => (x.adChannel?.id ?? x.adChannelId) === selectedChannelId,
    )
    return {
      internalAccountId: acc?.id ?? null,
      accountId: pivot?.adChannel?.adProviderId ?? null,
    }
  }, [accounts, selectedAccountId, selectedChannelId])

  const { data, error, fetchNextPage, hasNextPage, isFetchingNextPage, refetch, reset } =
    useCampaignsInfiniteQuery(
      {
        internalAccountId: internalAccountId,
        accountId: accountId,
        limit: 30,
        fields,
      },
      { hardResetWhenParamsMissing: true },
    )

  // local state để có thể update ngay lập tức
  const [campaigns, setCampaigns] = useState<FacebookCampaign[]>([])

  useEffect(() => {
    const flatItems = data?.pages?.flatMap((p) => p.data ?? []) ?? []
    setCampaigns(flatItems)
  }, [data?.pages])

  useEffect(() => {
    if (!internalAccountId || !accountId) return
    reset()
    refetch({ cancelRefetch: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshTick, refetch])

  const handleClickName = (row: FacebookCampaign) => {
    goToTabWithQueryChanges(TableConfigSourceEnum.ADSETS, {
      campaignId: row.id,
      adsetId: null,
    })
  }

  const handleToggleStatus = useCallback(
    async (row: FacebookCampaign) => {
      if (!row.id || !selectedAccountId || !selectedChannelId || !selectedProviderChannelId) return

      try {
        const result = await updateCampaignStatus({
          accountId: selectedAccountId,
          adChannelId: selectedChannelId,
          providerAdChannelId: selectedProviderChannelId,
          requestId: row.id,
          status:
            row.status === CampaignStatus.PAUSED ? CampaignStatus.ACTIVE : CampaignStatus.PAUSED,
        })

        if (result?.success) {
          setCampaigns((prev) =>
            prev.map((c) =>
              c.id === row.id
                ? {
                    ...c,
                    status:
                      c.status === CampaignStatus.PAUSED
                        ? CampaignStatus.ACTIVE
                        : CampaignStatus.PAUSED,
                  }
                : c,
            ),
          )
        }
      } catch (err) {
        console.error("Update failed", err)
      }
    },
    [selectedAccountId, selectedChannelId, selectedProviderChannelId],
  )

  return (
    <div className="w-full">
      {!selectedChannelId && <div className="p-4">Chưa chọn kênh quảng cáo</div>}
      {error && <div className="p-4 text-red-600">Lỗi: {error.message}</div>}
      <CampaignTable
        data={{ items: campaigns, hasMore: !!hasNextPage }}
        hasMore={!!hasNextPage}
        isFetchingMore={isFetchingNextPage}
        onLoadMore={fetchNextPage}
        onNameClick={handleClickName}
        onView={onView}
        // truyền xuống để table gọi ngược lên update state
        onToggleStatus={handleToggleStatus}
      />
    </div>
  )
}
