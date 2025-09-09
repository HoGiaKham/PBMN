import { DataSource, TableConfigSource } from "@/features/table-config/types"
import { useAdsetsInfiniteQuery } from "@/hooks/queries/useAdsetsQuery"
import { buildFacebookFieldsFromActiveConfig } from "@/lib/server/buildFacebookFieldsFromMetas"
import { useEffect, useMemo } from "react"
import { useActiveTableConfig } from "../../provider.active-config"
import { useAdChannels } from "../../provider.ad-channels"
import AdsetTable from "../tables/adset/AdsetTable"
import { FacebookAdset } from "@/features/facebook/types"

type Props = {
  onView: (row: FacebookAdset) => void
}

export default function FacebookAdsetsTab({ onView }: Props) {
  const {
    accounts,
    selectedAccountId,
    selectedChannelId,
    selectedCampaignId,
    goToTabWithQueryChanges,
    refreshTick,
  } = useAdChannels()
  const { activeConfig } = useActiveTableConfig()

  const fields = useMemo(() => {
    if (!activeConfig || activeConfig.source != TableConfigSource.ADSETS) return undefined

    return buildFacebookFieldsFromActiveConfig(activeConfig, {
      defaultFields: ["id", "name", "status", "campaign_id"],
      includeSources: [
        DataSource.INSIGHTS,
        DataSource.ADS,
        DataSource.ADSETS,
        DataSource.CAMPAIGNS,
      ],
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
    useAdsetsInfiniteQuery(
      {
        internalAccountId: internalAccountId,
        accountId: accountId,
        campaignId: selectedCampaignId,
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

  const handleClickName = (row: FacebookAdset) => {
    goToTabWithQueryChanges(TableConfigSource.ADS, { adsetId: row.id })
  }

  const flatItems = useMemo(() => {
    return data?.pages?.flatMap((p) => p.data ?? []) ?? []
  }, [data?.pages])

  return (
    <div className="w-full">
      {!selectedChannelId && <div className="p-4">Chưa chọn kênh quảng cáo</div>}
      {error && <div className="p-4 text-red-600">Lỗi: {error.message}</div>}
      <AdsetTable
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
