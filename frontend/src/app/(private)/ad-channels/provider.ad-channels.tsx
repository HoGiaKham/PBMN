"use client"

import type { AccountWithAdChannels } from "@/features/account/types"
import { TableConfigSourceEnum } from "@/features/table-config/types"
import { useAccountsWithAdChannelsQuery } from "@/hooks/queries/useAccountsAdChannelsQuery"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import type { Route } from "next"
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"

type Ctx = {
  // data
  accounts: AccountWithAdChannels[] | undefined
  isLoading: boolean
  error: unknown
  refetch: () => Promise<unknown>

  // selection
  selectedAccountId: string | null
  selectedProviderAccountId: string | null
  selectedChannelId: string | null
  selectedProviderChannelId: string | null
  selectedCampaignId: string | null
  selectedAdsetId: string | null
  selectedTab: TableConfigSourceEnum

  // actions
  // setAccount: (id: number | null) => void;
  setChannel: (channelId: string | null, accountId?: string | null) => void
  // setCampaign: (id: string | null) => void;
  // setAdset: (id: string | null) => void;
  setTab: (tab: TableConfigSourceEnum) => void
  goToTabWithQueryChanges: (
    tab: TableConfigSourceEnum,
    changes?: { campaignId?: string | null; adsetId?: string | null },
  ) => void
  refreshTick: number
  triggerRefresh: () => void
}

const AdChannelsContext = createContext<Ctx | undefined>(undefined)

// accountId là snowflake string, channelId hiện còn number
const parseAccountId = (v: string | null): string | null => (!v || !/^\d+$/.test(v) ? null : v)
const parseChannelId = (v: string | null): string | null => (!v || !/^\d+$/.test(v) ? null : v)
// campaignId/adsetId là string (không validate pattern ở đây để linh hoạt)
const parseStrId = (v: string | null): string | null => (v && v.trim().length ? v : null)
const parseTab = (v: string | null): TableConfigSourceEnum =>
  v === TableConfigSourceEnum.ADSETS || v === TableConfigSourceEnum.ADS
    ? (v as TableConfigSourceEnum)
    : TableConfigSourceEnum.CAMPAIGNS

export function AdChannelsProvider({ children }: { children: React.ReactNode }) {
  const {
    data: accounts,
    isLoading,
    error,
    refetch,
  } = useAccountsWithAdChannelsQuery({ isActive: true })
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null)
  const [selectedProviderAccountId, setSelectedProviderAccountId] = useState<string | null>(null)
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null)
  const [selectedProviderChannelId, setSelectedProviderChannelId] = useState<string | null>(null)
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null)
  const [selectedAdsetId, setSelectedAdsetId] = useState<string | null>(null)
  const [selectedTab, setSelectedTab] = useState<TableConfigSourceEnum>(
    TableConfigSourceEnum.CAMPAIGNS,
  )
  const [refreshTick, setRefreshTick] = useState<number>(0)
  const triggerRefresh = useCallback(() => setRefreshTick((t) => t + 1), [])

  const updateQuery = useCallback(
    (next: {
      accountId?: string | null
      channelId?: string | null
      campaignId?: string | null
      adsetId?: string | null
      tab?: TableConfigSourceEnum | null
    }) => {
      const params = new URLSearchParams(searchParams.toString())

      const writeAccountId = (key: string, v?: string | null) => {
        if (v === undefined) return
        if (v === null) params.delete(key)
        else params.set(key, v)
      }
      const writeChannelId = (key: string, v?: string | null) => {
        if (v === undefined) return
        if (v === null) params.delete(key)
        else params.set(key, v)
      }
      const writeStr = (key: string, v?: string | null) => {
        if (v === undefined) return
        if (v === null || v.trim() === "") params.delete(key)
        else params.set(key, v)
      }

      // act (account id snowflake string)
      writeAccountId("act", next.accountId)
      // id (channel id number)
      writeChannelId("id", next.channelId)

      // campaignId / adsetId (strings)
      writeStr("campaignId", next.campaignId)
      writeStr("adsetId", next.adsetId)

      // tab
      if (next.tab !== undefined && next.tab !== null) params.set("tab", next.tab)

      const url = `${pathname}?${params.toString()}` as Route
      router.replace(url, { scroll: false })
    },
    [router, pathname, searchParams],
  )

  // Lưu updateQuery vào ref để tránh vòng lặp trong useEffect
  const updateQueryRef = useRef(updateQuery)
  useEffect(() => {
    updateQueryRef.current = updateQuery
  }, [updateQuery])

  // Track xem đã normalize lần đầu chưa (chỉ normalize 1 lần lúc render)
  const hasNormalizedRef = useRef(false)

  // Đồng bộ state từ URL + dữ liệu; normalize URL chỉ 1 lần lúc render
  useEffect(() => {
    if (!accounts?.length) return

    const qpAccountId = parseAccountId(searchParams.get("act"))
    const qpChannelId = parseChannelId(searchParams.get("id"))
    const qpCampaignId = parseStrId(searchParams.get("campaignId"))
    const qpAdsetId = parseStrId(searchParams.get("adsetId"))
    const qpTab = parseTab(searchParams.get("tab"))

    // chọn account: ưu tiên QP, fallback account có channel
    const acc =
      (qpAccountId && accounts.find((a) => a.id === qpAccountId)) ||
      accounts.find((a) => (a.accountAdChannels?.length ?? 0) > 0) ||
      null

    if (!acc) {
      setSelectedAccountId(null)
      setSelectedChannelId(null)
      setSelectedCampaignId(null)
      setSelectedAdsetId(null)
      setSelectedTab(qpTab)
      // Chỉ normalize 1 lần lúc render
      if (!hasNormalizedRef.current) {
        hasNormalizedRef.current = true
        updateQueryRef.current({
          accountId: null,
          channelId: null,
          campaignId: null,
          adsetId: null,
          tab: qpTab,
        })
      }
      return
    }

    const channels = acc.accountAdChannels ?? []
    const chFromQP = qpChannelId
      ? (channels.find((x) => (x.adChannel?.id ?? x.adChannelId) === qpChannelId)?.adChannel ??
        null)
      : null
    const firstCh = channels.find((x) => !!x.adChannel)?.adChannel ?? null
    const ch = chFromQP ?? firstCh

    // giữ nguyên string id từ URL (chưa có list campaigns/adsets để validate)
    const campaignId = qpCampaignId ?? null
    const adsetId = qpAdsetId ?? null

    setSelectedAccountId(acc.id)
    setSelectedProviderAccountId(acc.providerAccountId)
    setSelectedChannelId(ch?.id ?? null)
    setSelectedProviderChannelId(ch?.adProviderId ?? null)
    setSelectedCampaignId(campaignId)
    setSelectedAdsetId(adsetId)
    setSelectedTab(qpTab)

    // Chỉ normalize 1 lần lúc render, những lần sau chỉ sync state từ URL
    if (!hasNormalizedRef.current) {
      const needNormalize =
        (qpAccountId ?? null) !== acc.id ||
        (qpChannelId ?? null) !== (ch?.id ?? null) ||
        parseTab(searchParams.get("tab")) !== qpTab ||
        (qpCampaignId ?? null) !== campaignId ||
        (qpAdsetId ?? null) !== adsetId

      if (needNormalize) {
        hasNormalizedRef.current = true
        updateQueryRef.current({
          accountId: acc.id,
          channelId: ch?.id ?? null,
          campaignId,
          adsetId,
          tab: qpTab,
        })
      } else {
        hasNormalizedRef.current = true
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accounts, searchParams])

  // const setAccount = useCallback(
  // 	(accountId: number | null) => {
  // 		setSelectedAccountId(accountId);

  // 		if (accountId == null) {
  // 			setSelectedChannelId(null);
  // 			setSelectedCampaignId(null);
  // 			setSelectedAdsetId(null);
  // 			updateQuery({ accountId: null, channelId: null, campaignId: null, adsetId: null }); // giữ tab hiện tại
  // 			return;
  // 		}

  // 		const acc = accounts?.find((a) => a.id === accountId);
  // 		const firstCh = acc?.accountAdChannels?.find((x) => !!x.adChannel)?.adChannel ?? null;

  // 		setSelectedChannelId(firstCh?.id ?? null);
  // 		setSelectedCampaignId(null); // reset khi đổi account/channel
  // 		setSelectedAdsetId(null);
  // 		updateQuery({ accountId, channelId: firstCh?.id ?? null, campaignId: null, adsetId: null }); // giữ tab hiện tại
  // 	},
  // 	[accounts, updateQuery]
  // );

  const setChannel = useCallback(
    (channelId: string | null, accountId?: string | null) => {
      // setSelectedAccountId(accountId ?? null);
      // setSelectedChannelId(channelId ?? null);
      // setSelectedCampaignId(null);
      // setSelectedAdsetId(null);
      updateQuery({
        accountId,
        channelId: channelId ?? null,
        campaignId: null,
        adsetId: null,
      })
    },
    [updateQuery],
  )

  // const setCampaign = useCallback(
  // 	(campaignId: string | null) => {
  // 		setSelectedCampaignId(campaignId ?? null);
  // 		// đổi campaign → reset adset
  // 		setSelectedAdsetId(null);
  // 		updateQuery({ campaignId: campaignId ?? null, adsetId: null });
  // 	},
  // 	[updateQuery]
  // );

  // const setAdset = useCallback(
  // 	(adsetId: string | null) => {
  // 		setSelectedAdsetId(adsetId ?? null);
  // 		updateQuery({ adsetId: adsetId ?? null });
  // 	},
  // 	[updateQuery]
  // );

  const goToTabWithQueryChanges = useCallback(
    (
      nextTab: TableConfigSourceEnum,
      changes?: {
        campaignId?: string | null
        adsetId?: string | null
      },
    ) => {
      // Tính giá trị tiếp theo dựa trên tab + thay đổi truyền vào
      const nextCampaignId =
        changes?.campaignId !== undefined
          ? changes.campaignId
          : nextTab === TableConfigSourceEnum.CAMPAIGNS
            ? null
            : selectedCampaignId // giữ nguyên nếu sang ADSETS/ADS mà không truyền

      const nextAdsetId =
        changes?.adsetId !== undefined
          ? changes.adsetId
          : nextTab === TableConfigSourceEnum.CAMPAIGNS
            ? null
            : nextTab === TableConfigSourceEnum.ADSETS
              ? null // về ADSETS thì clear adsetId
              : selectedAdsetId // sang ADS mà không truyền thì giữ adsetId hiện tại

      // Cập nhật local state trước
      setSelectedCampaignId(nextCampaignId)
      setSelectedAdsetId(nextAdsetId)
      setSelectedTab(nextTab)

      // Ghi URL một lần
      updateQuery({
        campaignId: nextCampaignId,
        adsetId: nextAdsetId,
        tab: nextTab,
      })
    },
    [
      selectedCampaignId,
      selectedAdsetId,
      setSelectedCampaignId,
      setSelectedAdsetId,
      setSelectedTab,
      updateQuery,
    ],
  )

  const setTab = useCallback(
    (tab: TableConfigSourceEnum) => {
      setSelectedTab(tab)
      updateQuery({ tab })
    },
    [updateQuery],
  )

  const value = useMemo<Ctx>(
    () => ({
      accounts,
      isLoading,
      error,
      refetch,
      selectedAccountId,
      selectedProviderAccountId,
      selectedChannelId,
      selectedProviderChannelId,
      selectedCampaignId,
      selectedAdsetId,
      selectedTab,
      // setAccount,
      setChannel,
      // setCampaign,
      // setAdset,
      setTab,
      goToTabWithQueryChanges,
      refreshTick,
      triggerRefresh,
    }),
    [
      accounts,
      isLoading,
      error,
      refetch,
      selectedAccountId,
      selectedProviderAccountId,
      selectedChannelId,
      selectedProviderChannelId,
      selectedCampaignId,
      selectedAdsetId,
      selectedTab,
      // setAccount,
      setChannel,
      // setCampaign,
      // setAdset,
      setTab,
      goToTabWithQueryChanges,
      refreshTick,
      triggerRefresh,
    ],
  )

  return <AdChannelsContext.Provider value={value}>{children}</AdChannelsContext.Provider>
}

export function useAdChannels() {
  const ctx = useContext(AdChannelsContext)
  if (!ctx) throw new Error("useAdChannels must be used within AdChannelsProvider")
  return ctx
}
