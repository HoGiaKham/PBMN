"use client"

import { useState } from "react"
import type { AdActionLog } from "@/features/marketing/facebook-ad-action/types/ad-action-log"
import {
  LuBadgeAlert as CheckCircle,
  LuChevronRight as ChevronRight,
  LuChevronDown as ChevronDown,
  LuRefreshCcw as RefreshCcw,
  LuBadgeAlert,
} from "react-icons/lu"

type ResultStatus = "SUCCESS" | "FAILED" | undefined

/** Icon trạng thái */
function StatusIcon({ status }: { status?: ResultStatus }) {
  if (status === "SUCCESS") return <CheckCircle size={16} className="text-green-600" />
  if (status === "FAILED") return <LuBadgeAlert size={16} className="text-red-600" />
  return <div className="w-4" />
}

/** Box hiển thị lỗi */
function ErrorBox({ error, level }: { error?: any; level: number }) {
  if (!error) return null
  const msg =
    error.error_user_title || error.error_user_msg || error.message || JSON.stringify(error)

  return (
    <div
      className="mr-3 mb-3 p-3 text-[0.8rem] text-danger bg-danger-bg border border-danger rounded"
      style={{ marginLeft: `${(level + 1) * 40}px` }}
    >
      <div className="font-medium">Lỗi:</div>
      <div>{msg}</div>
      {error.fbtrace_id && (
        <div className="text-[10px] text-slate-500">Trace ID: {error.fbtrace_id}</div>
      )}
    </div>
  )
}

/** Hàng chính */
function Row({
  status,
  label,
  name,
  id,
  open,
  onToggle,
  level = 0,
  onRetry,
}: {
  status?: ResultStatus
  label: string
  name: string
  id?: string
  open: boolean
  onToggle: () => void
  onRetry?: () => void
  level?: number
}) {
  return (
    <div className="flex items-center hover:bg-slate-50 cursor-pointer" onClick={onToggle}>
      {Array.from({ length: level + 1 }).map((_, col) => (
        <div key={col} className="flex justify-center w-10">
          {col === level ? <StatusIcon status={status} /> : null}
        </div>
      ))}
      <div className="py-2 text-[0.825rem] text-slate-700 flex-1 flex items-center space-x-2">
        <span>
          <span className="font-medium">{label}:</span> {name}
        </span>
        {id && <span className="text-xs text-slate-500 font-mono">({id})</span>}
        {status === "FAILED" && onRetry && (
          <button
            type="button"
            className="ml-2 inline-flex items-center text-xs px-2 py-0.5 border border-red-300 rounded text-red-600 hover:bg-red-50"
            onClick={(e) => {
              e.stopPropagation()
              onRetry()
            }}
          >
            <RefreshCcw size={12} className="mr-1" /> Retry
          </button>
        )}
      </div>
      <div className="flex justify-center w-6 pr-2">
        {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
      </div>
    </div>
  )
}

/** Quảng cáo */
function AdNode({ ad }: { ad: any }) {
  const [open, setOpen] = useState(false)
  const handleRetry = () => {
    console.log("Retry ad", ad)
  }
  return (
    <div>
      <Row
        status={ad.result?.status}
        label="Quảng cáo"
        name={ad.payload?.name}
        id={ad.result?.id}
        open={open}
        onToggle={() => setOpen(!open)}
        onRetry={ad.result?.status === "FAILED" ? handleRetry : undefined}
        level={2}
      />
      {open && (
        <div>
          <div className="ml-[120px] mr-3 my-3">
            <div className="p-3 text-[0.8rem] text-slate-700 space-y-1 bg-slate-50 border border-line rounded">
              <div>Trạng thái: {ad.payload?.status}</div>
              <div>Adset ID: {ad.payload?.adset_id}</div>
              <div>Creative ID: {ad.payload?.creative?.creative_id}</div>
            </div>
          </div>
          <ErrorBox error={ad.result?.error?.error || ad.result?.error} level={2} />
        </div>
      )}
    </div>
  )
}

/** Nhóm quảng cáo */
function AdsetNode({ adset }: { adset: any }) {
  const [open, setOpen] = useState(false)
  const handleRetry = () => {
    console.log("Retry adset", adset)
  }
  return (
    <div className="divide-y divide-line">
      <Row
        status={adset.result?.status}
        label="Nhóm quảng cáo"
        name={adset.payload?.name}
        id={adset.result?.id}
        open={open}
        onToggle={() => setOpen(!open)}
        onRetry={adset.result?.status === "FAILED" ? handleRetry : undefined}
        level={1}
      />
      {open && (
        <div>
          <div className="ml-[80px] mr-3 my-3">
            <div className="p-3 text-[0.8rem] text-slate-700 space-y-1 bg-slate-50 border border-line rounded">
              <div>Trạng thái: {adset.payload?.status}</div>
              <div>Ngân sách: {adset.payload?.daily_budget || "N/A"}</div>
              <div>Optimization Goal: {adset.payload?.optimization_goal}</div>
              <div>Destination: {adset.payload?.destination_type}</div>
            </div>
          </div>
          <div className="my-3">
            <ErrorBox error={adset.result?.error?.error || adset.result?.error} level={1} />
          </div>
        </div>
      )}
      {adset.ads?.map((ad: any, i: number) => (
        <AdNode key={i} ad={ad} />
      ))}
    </div>
  )
}

/** Chiến dịch */
function CampaignNode({ campaign }: { campaign: any }) {
  const [open, setOpen] = useState(false)
  const handleRetry = () => {
    console.log("Retry campaign", campaign)
  }
  return (
    <div className="border border-line rounded mb-4 divide-y divide-line">
      <Row
        status={campaign.result?.status}
        label="Chiến dịch"
        name={campaign.payload?.name}
        id={campaign.result?.id}
        open={open}
        onToggle={() => setOpen(!open)}
        onRetry={campaign.result?.status === "FAILED" ? handleRetry : undefined}
        level={0}
      />
      {open && (
        <div>
          <div className="ml-[40px] mr-3 my-3">
            <div className="p-3 text-[0.8rem] text-slate-700 space-y-1 bg-slate-50 border border-line rounded">
              <div>Trạng thái: {campaign.payload?.status}</div>
              <div>Mục tiêu: {campaign.payload?.objective || "N/A"}</div>
              <div>
                Special Categories: {campaign.payload?.special_ad_categories?.join(", ") || "N/A"}
              </div>
            </div>
          </div>
          <ErrorBox error={campaign.result?.error?.error || campaign.result?.error} level={0} />
        </div>
      )}
      {campaign.adsets?.map((adset: any, i: number) => (
        <AdsetNode key={i} adset={adset} />
      ))}
    </div>
  )
}

/** Root */
export default function CreateLogHierarchy({ log }: { log: AdActionLog }) {
  const { payload, response } = log
  const campaigns = response?.campaigns || payload?.campaigns || []

  if (!campaigns.length) return <p>Không có dữ liệu</p>

  return (
    <div>
      {campaigns.map((c: any, i: number) => (
        <CampaignNode key={i} campaign={c} />
      ))}
    </div>
  )
}
