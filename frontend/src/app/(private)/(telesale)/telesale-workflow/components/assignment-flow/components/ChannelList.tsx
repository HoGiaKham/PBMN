"use client"

import { FiLoader, FiSearch } from "react-icons/fi"
import Image from "next/image"
import type { AssignmentFlowChannelOption } from "@/features/telesales/types"
import { getFacebookPictureUrl } from "@/lib/constants/facebook"

type ChannelListProps = {
  channels: AssignmentFlowChannelOption[]
  selectedChannelIds: string[]
  onToggle: (channel: AssignmentFlowChannelOption) => void
  onSelectAll: () => void
  onDeselectAll: () => void
  search: string
  onSearchChange: (value: string) => void
  loading?: boolean
}

export default function ChannelList({
  channels,
  selectedChannelIds,
  onToggle,
  onSelectAll,
  onDeselectAll,
  search,
  onSearchChange,
  loading,
}: ChannelListProps) {
  const allSelected = channels.length > 0 && selectedChannelIds.length === channels.length
  const someSelected = selectedChannelIds.length > 0 && selectedChannelIds.length < channels.length

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-semibold text-slate-600">Chọn page (channel)</label>
        <div className="flex items-center gap-1">
          {channels.length > 0 && (
            <>
              {!allSelected && (
                <button
                  type="button"
                  onClick={onSelectAll}
                  className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded border border-line transition-colors"
                >
                  Chọn tất cả
                </button>
              )}
              {(allSelected || someSelected) && (
                <button
                  type="button"
                  onClick={onDeselectAll}
                  className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded border border-line transition-colors"
                >
                  Bỏ chọn tất cả
                </button>
              )}
            </>
          )}
        </div>
      </div>
      <div className="relative">
        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Tìm theo tên hoặc ID page..."
          className="w-full pl-9 pr-3 py-2 text-sm border border-line rounded focus:border-primary focus:outline-none"
        />
      </div>
      <div className="border border-line rounded max-h-[400px] overflow-y-auto custom-scrollbar">
        {loading ? (
          <div className="p-4 text-center text-sm text-slate-500">
            <FiLoader className="animate-spin mx-auto mb-2" />
            Đang tải...
          </div>
        ) : channels.length === 0 ? (
          <div className="p-4 text-center text-sm text-slate-500">
            {search ? "Không tìm thấy page nào" : "Chưa có page nào"}
          </div>
        ) : (
          <div className="divide-y divide-line">
            {channels.map((channel) => {
              const isSelected = selectedChannelIds.includes(channel.channelId)
              const avatarUrl = channel.providerId
                ? getFacebookPictureUrl(channel.providerId, "large")
                : null
              return (
                <button
                  key={channel.channelId}
                  type="button"
                  onClick={() => onToggle(channel)}
                  className={`w-full p-3 text-left hover:bg-slate-50 transition-colors flex items-center gap-3 ${
                    isSelected ? "bg-primary/5 border-l-2 border-l-primary" : ""
                  }`}
                >
                  {avatarUrl && (
                    <div className="shrink-0">
                      <Image
                        src={avatarUrl}
                        alt={channel.providerName || ""}
                        width={40}
                        height={40}
                        className="rounded-full"
                        unoptimized
                      />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {channel.providerName || "Không có tên"}
                    </p>
                    {channel.providerId && (
                      <p className="text-xs text-slate-500 truncate">ID: {channel.providerId}</p>
                    )}
                  </div>
                  {isSelected && (
                    <div className="shrink-0 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                      <div className="w-2 h-2 rounded-full bg-white" />
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
