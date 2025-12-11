import { AdStatus, type FacebookAd } from "@/features/facebook/types"
import { updateAdStatus } from "@/features/marketing/facebook-ad/services/facebook-ad.service"
import { DataSourceEnum, TableConfigSourceEnum } from "@/features/table-config/types"
import { useAdsInfiniteQuery } from "@/hooks/queries/infinite/useAdsQuery"
import { buildFacebookFieldsFromActiveConfig } from "@/lib/server/buildFacebookFieldsFromMetas"
import { useCallback, useEffect, useMemo, useState } from "react"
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
    selectedProviderChannelId,
    selectedCampaignId,
    selectedAdsetId,
    refreshTick,
  } = useAdChannels()
  const { activeConfig } = useActiveTableConfig()

  const fields = useMemo(() => {
    if (!activeConfig || activeConfig.source != TableConfigSourceEnum.ADS) return undefined

    return buildFacebookFieldsFromActiveConfig(activeConfig, {
      defaultFields: ["id", "name", "status", "adset_id", "campaign_id"],
      includeSources: [DataSourceEnum.INSIGHTS, DataSourceEnum.ADS],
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
    useAdsInfiniteQuery(
      {
        internalAccountId,
        accountId,
        campaignId: selectedCampaignId,
        adsetId: selectedAdsetId,
        limit: 30,
        fields,
      },
      { hardResetWhenParamsMissing: true },
    )

  // local state cho ads
  const [ads, setAds] = useState<FacebookAd[]>([])

  useEffect(() => {
    const flatItems = data?.pages?.flatMap((p) => p.data ?? []) ?? []
    setAds(flatItems)
  }, [data?.pages])

  useEffect(() => {
    if (!internalAccountId || !accountId) return
    reset()
    refetch({ cancelRefetch: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshTick, refetch])

  const handleClickName = (row: FacebookAd) => {
    onView(row)
  }

  const handleToggleStatus = useCallback(
    async (row: FacebookAd) => {
      if (!row.id || !selectedAccountId || !selectedChannelId || !selectedProviderChannelId) return
      try {
        const result = await updateAdStatus({
          accountId: selectedAccountId,
          adChannelId: selectedChannelId,
          providerAdChannelId: selectedProviderChannelId,
          requestId: row.id,
          status: row.status === AdStatus.PAUSED ? AdStatus.ACTIVE : AdStatus.PAUSED,
        })

        if (result?.success) {
          setAds((prev) =>
            prev.map((ad) =>
              ad.id === row.id
                ? {
                    ...ad,
                    status: ad.status === AdStatus.PAUSED ? AdStatus.ACTIVE : AdStatus.PAUSED,
                  }
                : ad,
            ),
          )
        }
      } catch (err) {
        console.error("Update ad status failed", err)
      }
    },
    [selectedAccountId, selectedChannelId, selectedProviderChannelId],
  )

  return (
    <div className="w-full">
      {!selectedChannelId && <div className="p-4">Chưa chọn kênh quảng cáo</div>}
      {error && <div className="p-4 text-red-600">Lỗi: {error.message}</div>}
      <AdTable
        data={{ items: ads, hasMore: !!hasNextPage }}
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
