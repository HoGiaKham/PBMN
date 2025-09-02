import { useFacebookInsightsQuery } from "@/hooks/queries/useInsightsQuery"
import { useMemo } from "react"
import FacebookInsightSidebar from "./FacebookInsightSidebar"
type Props = {
  accountId: string
  internalAccountId: number
  internalChannelId: number
  campaignId?: string
  adsetId?: string
  adId?: string
}
export default function FacebookInsightContent({
  accountId,
  internalAccountId,
  internalChannelId,
  campaignId,
  adsetId,
  adId,
}: Props) {
  console.log(accountId)

  return (
    <div className="flex max-h-screen">
      <div className="w-[300px] bg-slate-100 min-h-screen border-r border-line">
        {campaignId && (
          <FacebookInsightSidebar
            campaignId={campaignId}
            internalChannelId={internalChannelId}
            internalAccountId={internalAccountId}
          />
        )}
      </div>
      <div className="flex-1 max-h-screen overflow-hidden">
        <FacebookInsightPanel
          accountId={accountId}
          internalAccountId={internalAccountId}
          internalChannelId={internalChannelId}
          campaignId={campaignId ?? undefined}
          adsetId={adsetId ?? undefined}
          adId={adId ?? undefined}
        />
      </div>
    </div>
  )
}

function FacebookInsightPanel({
  accountId,
  internalChannelId,
  internalAccountId,
  campaignId,
  adsetId,
  adId,
}: Props) {
  const { level, filters } = useMemo(() => {
    if (adId) return { level: "ad" as const, filters: { ad_ids: [adId] } }
    if (adsetId) return { level: "adset" as const, filters: { adset_ids: [adsetId] } }
    return { level: "campaign" as const, filters: campaignId ? { campaign_ids: [campaignId] } : {} }
  }, [campaignId, adsetId, adId])

  const { data, isLoading, isError, error } = useFacebookInsightsQuery({
    internalAccountId,
    accountId,
    level,
    since: "2025-08-01",
    until: "2025-08-31",
    limit: 50,
    ...filters,
    fields: [
      "spend",
      "actions",
      "cost_per_action_type",
      "inline_link_clicks",
      "inline_link_click_ctr",
      "cost_per_inline_link_click",
      "cpc",
      "video_avg_time_watched_actions",
      "date_start",
      "date_stop",
    ],
  })

  // ===== Helpers =====
  const nf = useMemo(() => new Intl.NumberFormat("vi-VN"), [])
  const vnd = useMemo(
    () =>
      new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0, // VND không có phần thập phân
      }),
    [],
  )

  type Row = {
    spend?: string
    actions?: { action_type: string; value: string }[]
    cost_per_action_type?: { action_type: string; value: string }[]
    inline_link_click_ctr?: string
    cost_per_inline_link_click?: string
    cpc?: string
    video_avg_time_watched_actions?: { action_type: string; value: string }[]
  }

  const getFirstRow = (d: any): Row | null => (d?.data?.length ? d.data[0] : null)

  const pickAction = (row: Row | null, types: string[]) => {
    if (!row?.actions) return 0
    const hit = types.find((t) => row.actions!.some((a) => a.action_type === t))
    return hit ? Number(row.actions!.find((a) => a.action_type === hit)!.value || 0) : 0
  }

  const pickCostPer = (row: Row | null, types: string[]) => {
    if (!row?.cost_per_action_type) return 0
    const hit = types.find((t) => row.cost_per_action_type!.some((a) => a.action_type === t))
    return hit
      ? Number(row.cost_per_action_type!.find((a) => a.action_type === hit)!.value || 0)
      : 0
  }

  const fmtCount = (n: number) => (n > 0 ? nf.format(n) : "-")
  const fmtMoney = (n: number) => (n > 0 ? vnd.format(Math.round(n)) : "-")
  const fmtPercent = (s?: string) => {
    if (!s) return "-"
    const n = Number(s)
    if (Number.isNaN(n)) return "-"
    // API trả "0.4333" nghĩa là 0.4333% -> giữ 2 chữ số
    return `${n.toFixed(2)}%`
  }
  const fmtSeconds = (s: string | number | undefined) => {
    const n = Number(s ?? 0)
    if (!n) return "-"
    return `${nf.format(n)} s`
  }

  // ===== Map field =====
  const row = getFirstRow(data)

  // Purchases
  const PURCHASE_TYPES = [
    "omni_purchase",
    "purchase",
    "offsite_conversion.fb_pixel_purchase",
    "onsite_conversion.purchase",
    "onsite_web_purchase",
    "onsite_app_purchase",
  ]
  const purchases = pickAction(row, PURCHASE_TYPES)
  let cpaPurchase = pickCostPer(row, PURCHASE_TYPES)
  if (!cpaPurchase && purchases > 0) {
    // fallback: tính spend / purchases
    const spend = Number(row?.spend ?? 0)
    if (spend > 0) cpaPurchase = spend / purchases
  }

  // Initiate Checkout
  const INITIATE_TYPES = [
    "omni_initiated_checkout",
    "initiate_checkout",
    "offsite_conversion.fb_pixel_initiate_checkout",
    "onsite_conversion.initiate_checkout",
    "onsite_web_initiate_checkout",
  ]
  const initiates = pickAction(row, INITIATE_TYPES)
  const cpaInitiate = pickCostPer(row, INITIATE_TYPES)

  // Messaging conversation started
  const MSG_START_TYPES = [
    "onsite_conversion.messaging_conversation_started_7d",
    "onsite_conversion.total_messaging_connection",
    "onsite_conversion.messaging_first_reply",
  ]
  const msgStarts = pickAction(row, MSG_START_TYPES)
  const cpaMsgStart = pickCostPer(row, MSG_START_TYPES)

  // Avg watch time (video)
  const avgWatchSec = row?.video_avg_time_watched_actions?.find(
    (a) => a.action_type === "video_view",
  )?.value

  // Link CTR & CPC
  const linkCtr = row?.inline_link_click_ctr
  const linkCpc = Number(row?.cost_per_inline_link_click ?? 0) || Number(row?.cpc ?? 0) // fallback

  return (
    <div className="p-4 space-y-4 overflow-auto">
      <h3 className="text-lg font-semibold">Facebook Insight</h3>

      {/* Info */}
      <div className="text-sm text-gray-600 grid grid-cols-2 gap-y-1">
        <div>
          <span className="font-medium">Account ID:</span> {accountId}
        </div>
        <div>
          <span className="font-medium">Internal Account ID:</span> {internalAccountId}
        </div>
        <div>
          <span className="font-medium">Level:</span> {level}
        </div>
        <div>
          <span className="font-medium">Campaign ID:</span> {campaignId ?? "-"}
        </div>
        <div>
          <span className="font-medium">Adset ID:</span> {adsetId ?? "-"}
        </div>
        <div>
          <span className="font-medium">Ad ID:</span> {adId ?? "-"}
        </div>
      </div>

      {/* Loading / Error */}
      {isLoading && <p className="text-sm text-gray-500">Đang tải dữ liệu…</p>}
      {isError && <p className="text-sm text-red-600">Lỗi: {(error as Error)?.message}</p>}

      {/* Metrics */}
      {!isLoading && !isError && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <MetricCard label="Lượt mua" value={fmtCount(purchases)} />
          <MetricCard label="Giá 1 lượt mua" value={fmtMoney(cpaPurchase)} />

          <MetricCard label="Lượt bắt đầu thanh toán" value={fmtCount(initiates)} />
          <MetricCard label="Giá 1 lượt bắt đầu thanh toán" value={fmtMoney(cpaInitiate)} />

          <MetricCard label="Lượt bắt đầu trò chuyện qua tin nhắn" value={fmtCount(msgStarts)} />
          <MetricCard label="Giá 1 lượt bắt đầu trò chuyện" value={fmtMoney(cpaMsgStart)} />

          <MetricCard label="Thời gian xem trung bình" value={fmtSeconds(avgWatchSec)} />
          <MetricCard label="CTR (nhấp vào liên kết)" value={fmtPercent(linkCtr)} />
          <MetricCard label="CPC (nhấp vào liên kết)" value={fmtMoney(linkCpc)} />
        </div>
      )}
    </div>
  )
}

function MetricCard({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-md border border-slate-200 bg-white p-3">
      <div className="text-[12px] text-slate-500 font-medium">{label}</div>
      <div className="mt-1 text-[15px] font-semibold text-slate-900">{value}</div>
    </div>
  )
}
