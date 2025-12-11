import { AdsetStatus, type FacebookAdset } from "@/features/facebook/types"
import { updateAdsetStatus } from "@/features/marketing/facebook-adset/services/facebook-adset.service"
import { DataSourceEnum, TableConfigSourceEnum } from "@/features/table-config/types"
import { useAdsetsInfiniteQuery } from "@/hooks/queries/infinite/useAdsetsQuery"
import { buildFacebookFieldsFromActiveConfig } from "@/lib/server/buildFacebookFieldsFromMetas"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useActiveTableConfig } from "../../provider.active-config"
import { useAdChannels } from "../../provider.ad-channels"
import AdsetTable from "../tables/adset/AdsetTable"

type Props = {
  onView: (row: FacebookAdset) => void
}

export default function FacebookAdsetsTab({ onView }: Props) {
  const {
    accounts,
    selectedAccountId,
    selectedChannelId,
    selectedProviderChannelId,
    selectedCampaignId,
    goToTabWithQueryChanges,
    refreshTick,
  } = useAdChannels()
  const { activeConfig } = useActiveTableConfig()

  const fields = useMemo(() => {
    if (!activeConfig || activeConfig.source != TableConfigSourceEnum.ADSETS) return undefined

    return buildFacebookFieldsFromActiveConfig(activeConfig, {
      defaultFields: ["id", "name", "status", "campaign_id"],
      includeSources: [DataSourceEnum.INSIGHTS, DataSourceEnum.ADSETS],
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
    useAdsetsInfiniteQuery(
      {
        internalAccountId,
        accountId,
        campaignId: selectedCampaignId,
        limit: 30,
        fields,
      },
      { hardResetWhenParamsMissing: true },
    )

  // local state để có thể update status mà không cần refetch
  const [adsets, setAdsets] = useState<FacebookAdset[]>([])

  useEffect(() => {
    const flatItems = data?.pages?.flatMap((p) => p.data ?? []) ?? []
    setAdsets(flatItems)
  }, [data?.pages])

  useEffect(() => {
    if (!internalAccountId || !accountId) return
    reset()
    refetch({ cancelRefetch: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshTick, refetch])

  const handleClickName = (row: FacebookAdset) => {
    goToTabWithQueryChanges(TableConfigSourceEnum.ADS, { adsetId: row.id })
  }

  // Toggle status giống CampaignTab
  const handleToggleStatus = useCallback(
    async (row: FacebookAdset) => {
      if (!row.id || !selectedAccountId || !selectedChannelId || !selectedProviderChannelId) return
      try {
        const result = await updateAdsetStatus({
          accountId: selectedAccountId,
          adChannelId: selectedChannelId,
          providerAdChannelId: selectedProviderChannelId,
          requestId: row.id,
          status: row.status === AdsetStatus.PAUSED ? AdsetStatus.ACTIVE : AdsetStatus.PAUSED,
        })

        if (result?.success) {
          setAdsets((prev) =>
            prev.map((a) =>
              a.id === row.id
                ? {
                    ...a,
                    status:
                      a.status === AdsetStatus.PAUSED ? AdsetStatus.ACTIVE : AdsetStatus.PAUSED,
                  }
                : a,
            ),
          )
        }
      } catch (err) {
        console.error("Update adset status failed", err)
      }
    },
    [selectedAccountId, selectedChannelId, selectedProviderChannelId],
  )

  return (
    <div className="w-full">
      {!selectedChannelId && <div className="p-4">Chưa chọn kênh quảng cáo</div>}
      {error && <div className="p-4 text-red-600">Lỗi: {error.message}</div>}
      <AdsetTable
        data={{ items: adsets, hasMore: !!hasNextPage }}
        hasMore={!!hasNextPage}
        isFetchingMore={isFetchingNextPage}
        onLoadMore={fetchNextPage}
        onNameClick={handleClickName}
        onView={onView}
        onToggleStatus={handleToggleStatus}
      />
    </div>
  )
}
