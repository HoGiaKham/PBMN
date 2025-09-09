import { FacebookAd } from "@/features/facebook/types"
import { DataSource, TableConfigSource } from "@/features/table-config/types"
import { useAdsInfiniteQuery } from "@/hooks/queries/useAdsQuery"
import { buildFacebookFieldsFromActiveConfig } from "@/lib/server/buildFacebookFieldsFromMetas"
import { useEffect, useMemo } from "react"
import { useActiveTableConfig } from "../../provider.active-config"
import { useAdChannels } from "../../provider.ad-channels"
import AdTable from "../tables/ads/AdTable"

type Props = {
  onView: (row: FacebookAd) => void
}

export default function FacebookAdsTab({ onView }: Props) {
  const {
    accounts,
    selectedAccountId,
    selectedChannelId,
    selectedCampaignId,
    selectedAdsetId,
    refreshTick,
  } = useAdChannels()
  const { activeConfig } = useActiveTableConfig()

  const fields = useMemo(() => {
    if (!activeConfig || activeConfig.source != TableConfigSource.ADS) return undefined

    return buildFacebookFieldsFromActiveConfig(activeConfig, {
      defaultFields: ["id", "name", "status", "adset_id", "campaign_id"],
      includeSources: [DataSource.INSIGHTS, DataSource.ADS, DataSource.CAMPAIGNS],
    })
  }, [activeConfig])

  const { internalAccountId, accountId } = useMemo(() => {
    if (!accounts || !selectedChannelId) return { internalAccountId: null, accountId: null }

    const acc = accounts.find((a) => a.id === selectedAccountId)
    const pivot = acc?.accountAdChannels?.find(
      (x) => (x.adChannel?.id ?? x.adChannelId) === selectedChannelId,
    )

    return {
      internalAccountId: acc?.id ?? null, // id nội bộ
      accountId: pivot?.adChannel?.adProviderId ?? null, // FB ad account id (act_123/123)
    }
  }, [accounts, selectedAccountId, selectedChannelId])

  const { data, error, fetchNextPage, hasNextPage, isFetchingNextPage, refetch, reset } =
    useAdsInfiniteQuery(
      {
        internalAccountId: internalAccountId,
        accountId: accountId,
        campaignId: selectedCampaignId,
        adsetId: selectedAdsetId,
        limit: 30,
        fields,
      },
      { hardResetWhenParamsMissing: true },
    )

  useEffect(() => {
    if (!internalAccountId || !accountId) return
    reset()
    refetch({ cancelRefetch: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshTick, refetch])

  const handleClickName = (row: FacebookAd) => {
    onView(row)
  }

  const flatItems = useMemo(() => {
    return data?.pages?.flatMap((p) => p.data ?? []) ?? []
  }, [data?.pages])

  return (
    <div className="w-full">
      {!selectedChannelId && <div className="p-4">Chưa chọn kênh quảng cáo</div>}
      {error && <div className="p-4 text-red-600">Lỗi: {error.message}</div>}
      <AdTable
        data={{ items: flatItems, hasMore: !!hasNextPage }}
        hasMore={!!hasNextPage}
        isFetchingMore={isFetchingNextPage}
        onLoadMore={fetchNextPage}
        onNameClick={handleClickName}
        onView={onView}
      />
    </div>
  )
}
