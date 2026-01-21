"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useMemo, useState } from "react"
import Image from "next/image"
import SearchInput from "@/components/common/form/SearchInput"
import { getChannelsLookup } from "@/features/telesales/services/telesales-flow-assignment.service"
import type { ChannelLookupResponse } from "@/features/telesales/types"
import { getFacebookPictureUrl } from "@/lib/server/getFacebookPublic"
import ConfigureChannelModal from "./ConfigureChannelModal"
import { isSearchMatch } from "@/lib/shared/utils/search-match.ts"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"

export default function ChannelManagementTab() {
  const queryClient = useQueryClient()
  const [selectedChannel, setSelectedChannel] = useState<ChannelLookupResponse | null>(null)
  const [search, setSearch] = useState("")
  
  // Lấy user hiện tại để check quyền owner
  const currentUserId = useAuthStore((s) => s.currentUser?.id)
  
  const { data: channels, isLoading } = useQuery({
    queryKey: ["channels-lookup"],
    queryFn: getChannelsLookup,
  })

  const filteredChannels = useMemo(() => {
    if (!channels) return []

    let result = channels

    // Filter by search sử dụng hàm helper từ HEAD
    result = result.filter((channel) =>
      isSearchMatch(channel, search, [
        (c) => c.providerName,
        (c) => c.providerId,
        (c) => c.flowName,
        (c) => c.connectorName,
        (c) => c.connectorUsername,
        (c) => c.ownerName,
        (c) => c.ownerUsername,
      ]),
    )

    // Sort: chưa kết nối flow (isAvailable = true) lên đầu
    return [...result].sort((a, b) => {
      if (a.isAvailable && !b.isAvailable) return -1
      if (!a.isAvailable && b.isAvailable) return 1
      return 0
    })
  }, [channels, search])

  // Tính toán thống kê channels
  const channelStats = useMemo(() => {
    if (!channels) {
      return {
        total: 0,
        withFlow: 0,
        withoutOwner: 0,
      }
    }
    return {
      total: channels.length,
      withFlow: channels.filter((c) => c.flowName).length,
      withoutOwner: channels.filter((c) => !c.ownerName).length,
    }
  }, [channels])

  return (
    <div className="w-full">
      {/* Channel Statistics */}
      <div className="flex items-center justify-between gap-4 flex-wrap bg-white border-b border-line p-3">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">Tổng số trang:</span>
          <span className="text-sm font-bold text-slate-800">{channelStats.total}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">Trang đã gán nguồn:</span>
          <span className="text-sm font-bold text-blue-600">{channelStats.withFlow}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">Trang chưa gán người sở hữu:</span>
          <span className="text-sm font-bold text-orange-600">{channelStats.withoutOwner}</span>
        </div>
      </div>
      <div className="p-3 space-y-3">
        {/* Header */}
        <div className="space-y-3">
          <div>
            <h1 className="text-sm font-bold text-slate-800">Tra cứu trang</h1>
            <p className="text-xs text-slate-500 mt-1">
              Xem danh sách tất cả trang trong hệ thống và trạng thái gán vào flow
            </p>
          </div>

          <div className="flex items-end justify-between gap-2">
            <SearchInput
              className="w-[500px]"
              placeholder="Tìm kiếm theo tên kênh, flow, owner..."
              onChange={setSearch}
              onSubmit={() => {}}
              debounceDelay={300}
            />
          </div>
        </div>

        {/* Card Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
            {[...Array(8)].map((_, i) => (
              <div
                key={i}
                className="bg-white border border-line rounded-df p-2"
              >
                <div className="h-4 bg-slate-200 rounded mb-2" />
                <div className="h-3 bg-slate-200 rounded w-2/3 mb-3" />
                <div className="h-3 bg-slate-200 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : filteredChannels.length === 0 ? (
          <div className="bg-white border border-line rounded-md p-8 text-center">
            <p className="text-sm text-slate-500">Không tìm thấy trang nào.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 3xl:grid-cols-5 gap-2">
          {filteredChannels.map((channel) => {
            const isOwner = currentUserId && channel.ownerId === currentUserId;
            return (
              <div
                key={channel.id}
                onClick={() => {
                  if (isOwner) setSelectedChannel(channel)
                }}
                className={`rounded-df p-2 transition-all bg-white border 
                  ${isOwner ? "cursor-pointer hover:shadow-md" : "cursor-default opacity-80"}
                  ${channel.isAvailable
                    ? "border-l-[5px] border-l-amber-600 border-t-amber-600 border-r-amber-600 border-b-amber-600" + (isOwner ? " hover:border-amber-700" : "")
                    : "border-l-[5px] border-l-green-600 border-t-green-600 border-r-green-600 border-b-green-600" + (isOwner ? " hover:border-green-700" : "")
                  }`}
              >
                {/* Header: Provider Picture + Name */}
                <div className="mb-2 flex items-start gap-2 ">
                  {channel.providerId && (
                    <div className="">
                      <Image
                        src={getFacebookPictureUrl(channel.providerId, "large")}
                        alt={channel.providerName || "Channel"}
                        width={50}
                        height={50}
                        className="min-w-[50px] min-h-[50px] max-w-[50px] max-h-[50px] rounded border border-line object-cover"
                        unoptimized
                        onError={(e) => {
                          const img = e.target as HTMLImageElement
                          img.src = "/images/avatar-placeholder.png"
                        }}
                      />
                    </div>
                  )}
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div
                      className={`font-semibold text-sm truncate ${channel.isAvailable ? "text-amber-900" : "text-green-900"}`}
                    >
                      {channel.providerName || "-"}
                    </div>
                    {channel.providerId && (
                      <div className="flex">
                        <div
                          className={`text-[0.775rem] font-semibold truncate ${channel.isAvailable ? "text-amber-800" : "text-green-800"
                            }`}
                        >
                          ID: {channel.providerId}
                        </div>
                      </div>
                    )}
                    <div className="space-y-0.5">
                      {/* Flow Name */}
                      <div className="flex-1 min-w-0">
                        <div
                          className={`text-[0.775rem] font-semibold truncate ${channel.isAvailable ? "text-amber-900" : "text-green-900"
                            }`}
                        >
                          Nguồn: {channel.flowName || "-"}
                        </div>
                      </div>
                      {/* Owner/Connector */}
                      <div className="flex-1 min-w-0">
                        {channel.ownerName ? (
                          <div className="text-[0.775rem] font-semibold truncate text-blue-800">
                            Người sở hữu: {channel.ownerName}
                          </div>
                        ) : channel.connectorName ? (
                          <div className="text-[0.775rem] font-semibold truncate text-red-800">
                            Người kết nối: {channel.connectorName}
                          </div>
                        ) : (
                          <div className={`text-[0.775rem] font-semibold truncate ${channel.isAvailable ? "text-red-900" : "text-green-900"}`}>
                            Người sở hữu: -
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
          </div>
        )}
      </div>
      
      {/* Modal - Chỉ có ở HEAD mới có */}
      {selectedChannel && (
        <ConfigureChannelModal
            channel={selectedChannel}
            onClose={() => setSelectedChannel(null)}
            onSuccess={() => queryClient.invalidateQueries({ queryKey: ["channels-lookup"] })}
        />
      )}
    </div>
  )
}