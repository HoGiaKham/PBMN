"use client"

import type { FacebookAd } from "@/features/facebook/types"
import { type CampaignChildrenResult } from "@/features/marketing/facebook-campaign/dto/get-campaign-children.dto"
import { useCampaignChildrenQuery } from "@/hooks/queries/infinite/useCampaignsQuery"
import { LuFile as File, LuFolder as Folder, LuFolderOpen as FolderOpen } from "react-icons/lu"
import { useMemo, useState } from "react"

interface Props {
  campaignId: string
  internalAccountId: string
  internalChannelId: string
}

export default function FacebookInsightSidebar({
  campaignId,
  internalAccountId,
  internalChannelId,
}: Props) {
  const { data, isLoading, isError, error } = useCampaignChildrenQuery({
    internalAccountId,
    internalChannelId,
    campaignId,
  })

  if (isLoading) return <div className="p-3 text-sm text-slate-500">Đang tải cây dữ liệu…</div>
  if (isError)
    return <div className="p-3 text-sm text-red-600">Lỗi: {(error as Error)?.message}</div>
  if (!data) return null

  return (
    <div className="p-3">
      <Tree data={data as CampaignChildrenResult} fallbackCampaignId={campaignId} />
    </div>
  )
}

/* ---------- Tree ---------- */
function Tree({
  data,
  fallbackCampaignId,
}: {
  data: CampaignChildrenResult
  fallbackCampaignId: string
}) {
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({})

  const toggle = (id: string) => setOpenMap((prev) => ({ ...prev, [id]: !prev[id] }))

  // group ads theo adset
  const adsByAdset = useMemo(() => {
    if (data.adsByAdset) return data.adsByAdset
    const grouped: Record<string, FacebookAd[]> = {}
    for (const ad of data.ads || []) {
      const k = String(ad.adset_id ?? "")
      if (!k) continue
      ;(grouped[k] ??= []).push(ad)
    }
    return grouped
  }, [data.adsByAdset, data.ads])

  // build tree nodes
  const root: TreeNode = useMemo(() => {
    const campaignId = data.campaign?.id ?? fallbackCampaignId
    const campaignLabel = data.campaign?.name || `Campaign ${campaignId}`

    const adsetNodes = (data.adsets || [])
      .filter((as) => as.id)
      .sort((a, b) => (a.name || "").localeCompare(b.name || ""))
      .map<TreeNode>((as) => ({
        id: `adset:${as.id}`,
        label: as.name || `Ad Set ${as.id}`,
        children: !as.id
          ? []
          : (adsByAdset[as.id] || [])
              .sort((a, b) => (a.name || "").localeCompare(b.name || ""))
              .map<TreeNode>((ad) => ({
                id: `ad:${ad.id}`,
                label: ad.name || `Ad ${ad.id}`,
              })),
      }))

    return {
      id: `campaign:${campaignId}`,
      label: campaignLabel,
      children: adsetNodes,
    }
  }, [data.campaign, data.adsets, adsByAdset, fallbackCampaignId])

  return (
    <div className="text-sm">
      <Node node={root} level={0} openMap={openMap} toggle={toggle} />
    </div>
  )
}

type TreeNode = {
  id: string
  label: string
  children?: TreeNode[]
}

// ====== NODE (dùng chung cho campaign/adset/ad) ======
function Node({
  node,
  level,
  openMap,
  toggle,
}: {
  node: TreeNode
  level: number
  openMap: Record<string, boolean>
  toggle: (id: string) => void
}) {
  const hasChildren = !!node.children?.length
  const open = openMap[node.id] ?? level === 0 // root mở mặc định

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => hasChildren && toggle(node.id)}
        className="w-full flex items-center gap-2 py-1 pr-2 rounded hover:bg-slate-50 text-left"
        title={node.label}
        aria-expanded={open}
        aria-controls={node.id}
      >
        <span className="shrink-0 text-slate-600">
          {hasChildren ? (
            open ? (
              <FolderOpen size={16} />
            ) : (
              <Folder size={16} />
            )
          ) : (
            <File size={14} />
          )}
        </span>
        <span className="truncate font-medium">{node.label}</span>
      </button>

      {hasChildren && open && (
        <div className="ml-4">
          {node.children!.map((child) => (
            <Node key={child.id} node={child} level={level + 1} openMap={openMap} toggle={toggle} />
          ))}
        </div>
      )}
    </div>
  )
}
