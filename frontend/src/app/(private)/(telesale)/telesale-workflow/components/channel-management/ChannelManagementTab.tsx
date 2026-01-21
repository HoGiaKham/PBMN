"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useMemo, useState } from "react"
import Image from "next/image"
import SearchInput from "@/components/common/form/SearchInput"
import { getChannelsLookup } from "@/features/telesales/services/telesales-flow-assignment.service"
import type { ChannelLookupResponse } from "@/features/telesales/types"
import { getFacebookPictureUrl } from "@/lib/constants/facebook"
import ConfigureChannelModal from "./ConfigureChannelModal"
import { isSearchMatch } from "@/lib/server/searchMatch"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"

export default function ChannelManagementTab() {
  const queryClient = useQueryClient()
  const [selectedChannel, setSelectedChannel] =
    useState<ChannelLookupResponse | null>(null)
  const [search, setSearch] = useState("")
  const currentUserId = useAuthStore((s) => s.currentUser?.id)

  const { data: channels, isLoading } = useQuery({
    queryKey: ["channels-lookup"],
    queryFn: getChannelsLookup,
  })

  const filteredChannels = useMemo(() => {
    if (!channels) return []

    let result = channels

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

    return [...result].sort((a, b) => {
      if (a.isAvailable && !b.isAvailable) return -1
      if (!a.isAvailable && b.isAvailable) return 1
      return 0
    })
  }, [channels, search])

  const channelStats = useMemo(() => {
    if (!channels) {
      return { total: 0, withFlow: 0, withoutOwner: 0 }
    }
    return {
      total: channels.length,
      withFlow: channels.filter((c) => c.flowName).length,
      withoutOwner: channels.filter((c) => !c.ownerName).length,
    }
  }, [channels])

  return (
    <div className="w-full">
      {/* Statistics */}
      <div className="flex items-center justify-between gap-4 flex-wrap bg-white border-b border-line p-3">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">Tổng số trang:</span>
          <span className="text-sm font-bold">{channelStats.total}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">Trang đã gán nguồn:</span>
          <span className="text-sm font-bold text-blue-600">
            {channelStats.withFlow}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">
            Trang chưa gán người sở hữu:
          </span>
          <span className="text-sm font-bold text-orange-600">
            {channelStats.withoutOwner}
          </span>
        </div>
      </div>

      <div className="p-3 space-y-3">
        <div>
          <h1 className="text-sm font-bold">Tra cứu trang</h1>
          <p className="text-xs text-slate-500">
            Xem danh sách tất cả trang trong hệ thống
          </p>
        </div>

        <SearchInput
          className="w-[500px]"
          placeholder="Tìm kiếm theo tên kênh, flow, owner..."
          onChange={setSearch}
          debounceDelay={300}
        />

        {isLoading ? (
          <div className="grid grid-cols-4 gap-2">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white border p-2 rounded-df h-20" />
            ))}
          </div>
        ) : filteredChannels.length === 0 ? (
          <div className="bg-white border rounded-md p-8 text-center text-sm">
            Không tìm thấy trang nào.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
            {filteredChannels.map((channel) => {
              const isOwner =
                currentUserId && channel.ownerId === currentUserId

              return (
                <div
                  key={channel.id}
                  onClick={() => isOwner && setSelectedChannel(channel)}
                  className={`rounded-df p-2 bg-white border transition-all
                    ${isOwner ? "cursor-pointer hover:shadow-md" : "opacity-80"}
                    ${
                      channel.isAvailable
                        ? "border-l-[5px] border-l-amber-600"
                        : "border-l-[5px] border-l-green-600"
                    }`}
                >
                  <div className="flex gap-2">
                    {channel.providerId && (
                      <Image
                        src={getFacebookPictureUrl(
                          channel.providerId,
                          "large",
                        )}
                        alt={channel.providerName || ""}
                        width={50}
                        height={50}
                        className="rounded border"
                        unoptimized
                      />
                    )}

                    <div className="min-w-0">
                      <div className="font-semibold truncate">
                        {channel.providerName || "-"}
                      </div>
                      <div className="text-xs truncate">
                        ID: {channel.providerId || "-"}
                      </div>
                      <div className="text-xs truncate">
                        Nguồn: {channel.flowName || "-"}
                      </div>
                      <div className="text-xs truncate">
                        Người sở hữu: {channel.ownerName || "-"}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {selectedChannel && (
        <ConfigureChannelModal
          channel={selectedChannel}
          onClose={() => setSelectedChannel(null)}
          onSuccess={() =>
            queryClient.invalidateQueries({ queryKey: ["channels-lookup"] })
          }
        />
      )}
    </div>
  )
}
