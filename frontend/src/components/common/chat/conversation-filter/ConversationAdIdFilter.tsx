"use client"

import { LuMegaphone, LuX } from "react-icons/lu"
import { useState, useRef, useEffect, useCallback, memo, useMemo } from "react"
import clsx from "clsx"
import { useAdChannelsQuery } from "@/hooks/queries/useAdChannelsQuery"
import { useAdsInfiniteQuery } from "@/hooks/queries/infinite/useAdsQuery"
import type { AdChannel } from "@/features/channel/types"
import type { FacebookAd } from "@/features/facebook/types"

interface ConversationAdIdFilterProps {
  selectedAdIds: string[]
  onAdIdsChange: (adIds: string[]) => void
}

// Component: Header của dropdown
const DropdownHeader = memo(function DropdownHeader({
  hasActiveFilter,
  onClear,
}: {
  hasActiveFilter: boolean
  onClear: () => void
}) {
  return (
    <div className="p-3 border-b border-line">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[0.85rem] font-semibold text-slate-700">
            Lọc theo ID quảng cáo
          </div>
          <div className="text-[0.75rem] text-slate-500 mt-1">
            Chọn từ danh sách hoặc nhập thủ công
          </div>
        </div>
        {hasActiveFilter && (
          <button
            type="button"
            onClick={onClear}
            className="text-[0.75rem] text-primary hover:text-primary-dark font-medium"
          >
            Xóa tất cả
          </button>
        )}
      </div>
    </div>
  )
})

// Component: Hiển thị danh sách Ad IDs đã chọn
const SelectedAdIdsList = memo(function SelectedAdIdsList({
  selectedAdIds,
  onRemove,
}: {
  selectedAdIds: string[]
  onRemove: (adId: string) => void
}) {
  if (selectedAdIds.length === 0) return null

  return (
    <div className="mb-3">
      <div className="text-[0.75rem] text-slate-600 mb-2 font-medium">
        Ad IDs đã chọn ({selectedAdIds.length}):
      </div>
      <div className="flex flex-wrap gap-2">
        {selectedAdIds.map((adId: string) => (
          <div
            key={adId}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-primary-bg text-primary text-[0.75rem] rounded-md border border-primary/20"
          >
            <span className="font-mono">{adId}</span>
            <button
              type="button"
              onClick={() => onRemove(adId)}
              className="hover:bg-primary/10 rounded-full p-0.5 transition-colors"
              title="Xóa"
            >
              <LuX className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
})

// Component: Item trong danh sách Ad Channel (cột trái)
const AdChannelListItem = memo(function AdChannelListItem({
  channel,
  isSelected,
  onClick,
}: {
  channel: AdChannel
  isSelected: boolean
  onClick: (channelId: string) => void
}) {
  const handleClick = useCallback(() => {
    onClick(channel.id)
  }, [channel.id, onClick])

  return (
    <button
      type="button"
      onClick={handleClick}
      className={clsx(
        "w-full flex items-center gap-3 px-3 py-2.5 text-left rounded-md transition-colors",
        isSelected
          ? "bg-blue-600 text-white"
          : "hover:bg-slate-50 text-slate-700",
      )}
    >
      <div className="flex-1 min-w-0">
        <div className={clsx("text-[0.75rem] font-medium truncate", isSelected && "text-white")}>
          {channel.adProviderName}
        </div>
        <div className={clsx("text-[0.7rem] truncate", isSelected ? "text-blue-100" : "text-slate-500")}>
          {channel.adProviderId}
        </div>
      </div>
    </button>
  )
})

// Component: Item trong danh sách Ad (cột phải)
const AdListItem = memo(function AdListItem({
  ad,
  isSelected,
  onToggle,
}: {
  ad: FacebookAd
  isSelected: boolean
  onToggle: (adId: string) => void
}) {
  const handleClick = useCallback(() => {
    if (ad.id) {
      onToggle(ad.id)
    }
  }, [ad.id, onToggle])

  return (
    <button
      type="button"
      onClick={handleClick}
      className={clsx(
        "w-full flex items-center gap-3 px-3 py-2.5 text-left rounded-md transition-colors hover:bg-slate-50",
        isSelected && "bg-blue-50",
      )}
    >
      <div
        className={clsx(
          "w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-colors",
          isSelected
            ? "bg-blue-600 border-blue-600"
            : "border-slate-300 hover:border-blue-400",
        )}
      >
        {isSelected && (
          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[0.75rem] font-medium text-slate-700 truncate">
          {ad.name || "Unnamed Ad"}
        </div>
        <div className="text-[0.7rem] text-slate-500 truncate">
          {ad.id}
        </div>
      </div>
    </button>
  )
})

// Component: Danh sách Ad Channels (cột trái)
const AdChannelList = memo(function AdChannelList({
  channels,
  selectedChannelId,
  onSelectChannel,
  isLoading,
}: {
  channels: AdChannel[]
  selectedChannelId: string | null
  onSelectChannel: (channelId: string) => void
  isLoading: boolean
}) {
  if (isLoading) {
    return (
      <div className="p-4 text-center text-[0.85rem] text-slate-500">
        Đang tải danh sách...
      </div>
    )
  }

  if (channels.length === 0) {
    return (
      <div className="p-4 text-center text-[0.85rem] text-slate-500">
        Không có tài khoản quảng cáo
      </div>
    )
  }

  return (
    <>
      {channels.map((channel) => (
        <AdChannelListItem
          key={channel.id}
          channel={channel}
          isSelected={selectedChannelId === channel.id}
          onClick={onSelectChannel}
        />
      ))}
    </>
  )
})

// Component: Danh sách Ads (cột phải)
const AdsList = memo(function AdsList({
  ads,
  selectedAdIds,
  onToggleAdId,
  isLoading,
}: {
  ads: FacebookAd[]
  selectedAdIds: string[]
  onToggleAdId: (adId: string) => void
  isLoading: boolean
}) {
  if (isLoading) {
    return (
      <div className="p-4 text-center text-[0.85rem] text-slate-500">
        Đang tải quảng cáo...
      </div>
    )
  }

  if (ads.length === 0) {
    return (
      <div className="p-4 text-center text-[0.85rem] text-slate-500">
        Chưa có quảng cáo
      </div>
    )
  }

  return (
    <>
      {ads.map((ad) => (
        <AdListItem
          key={ad.id}
          ad={ad}
          isSelected={ad.id ? selectedAdIds.includes(ad.id) : false}
          onToggle={onToggleAdId}
        />
      ))}
    </>
  )
})

// Component: Phần input thủ công
const ManualInputSection = memo(function ManualInputSection({
  adIdInput,
  onInputChange,
  onSubmit,
  onEscape,
}: {
  adIdInput: string
  onInputChange: (value: string) => void
  onSubmit: () => void
  onEscape: () => void
}) {
  return (
    <div className="p-3 border-b border-line">
      <div className="flex gap-2">
        <input
          type="text"
          value={adIdInput}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              onSubmit()
            } else if (e.key === "Escape") {
              onEscape()
            }
          }}
          placeholder="Nhập ID quảng cáo (cách nhau bằng dấu phẩy)"
          className="flex-1 px-3 py-2 border border-line rounded-md text-[0.85rem] focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
        />
        <button
          type="button"
          onClick={onSubmit}
          className="px-4 py-2 bg-primary text-white text-[0.8rem] rounded-md hover:bg-primary-dark transition-colors font-medium whitespace-nowrap"
        >
          Thêm
        </button>
      </div>
    </div>
  )
})

export default function ConversationAdIdFilter({
  selectedAdIds,
  onAdIdsChange,
}: ConversationAdIdFilterProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [adIdInput, setAdIdInput] = useState("")
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Lấy danh sách ad channels - chỉ load khi dropdown được mở
  const { data: adChannels = [], isLoading: isLoadingChannels } = useAdChannelsQuery(undefined, {
    enabled: isOpen,
  })

  // Tìm channel được chọn để lấy thông tin load ads
  const selectedChannel = useMemo(
    () => adChannels.find((ch) => ch.id === selectedChannelId) || null,
    [adChannels, selectedChannelId],
  )

  // Load ads khi có channel được chọn
  // internalAccountId phải là ID của FacebookAdAccount (từ accountAdChannels[0].accountId)
  const adsQueryParams = useMemo(() => {
    // Kiểm tra channel có đầy đủ thông tin
    if (!selectedChannel?.id || !selectedChannel?.adProviderId) {
      return {
        internalAccountId: undefined,
        accountId: undefined,
        fields: "id,name,status",
        limit: 50,
      }
    }

    // Kiểm tra accountAdChannels có tồn tại và có ít nhất 1 phần tử
    const accountAdChannel = selectedChannel.accountAdChannels?.[0]
    if (!accountAdChannel?.accountId) {
      return {
        internalAccountId: undefined,
        accountId: undefined,
        fields: "id,name,status",
        limit: 50,
      }
    }

    return {
      internalAccountId: accountAdChannel.accountId, // ID của FacebookAdAccount
      internalAdChannelId: selectedChannel.id, // ID của AdChannel (optional)
      accountId: selectedChannel.adProviderId, // Facebook account ID (act_xxx)
      fields: "id,name,status,effective_status",
      limit: 50,
      effective_status: "ACTIVE", // Chỉ lấy ads có effective_status ACTIVE
    }
  }, [selectedChannel])

  const {
    data: adsData,
    isLoading: isLoadingAds,
    isFetching: isFetchingAds,
  } = useAdsInfiniteQuery(adsQueryParams, { hardResetWhenParamsMissing: true })

  // Flatten ads từ infinite query
  const ads = useMemo(() => {
    return adsData?.pages?.flatMap((p) => p.data ?? []) ?? []
  }, [adsData?.pages])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isOpen])

  const handleAdIdSubmit = useCallback(() => {
    const trimmedInput = adIdInput.trim()
    if (!trimmedInput) return

    // Parse input: có thể là comma-separated hoặc single value
    const newAdIds = trimmedInput
      .split(",")
      .map((id) => id.trim())
      .filter((id) => id.length > 0)

    // Merge với adIds hiện tại, loại bỏ trùng lặp
    const updatedAdIds = Array.from(new Set([...selectedAdIds, ...newAdIds]))
    onAdIdsChange(updatedAdIds)
    setAdIdInput("")
  }, [adIdInput, selectedAdIds, onAdIdsChange])

  const handleAdIdRemove = useCallback(
    (adIdToRemove: string) => {
      const updatedAdIds = selectedAdIds.filter((id: string) => id !== adIdToRemove)
      onAdIdsChange(updatedAdIds)
    },
    [selectedAdIds, onAdIdsChange],
  )

  const handleSelectChannel = useCallback((channelId: string) => {
    setSelectedChannelId(channelId)
  }, [])

  const handleToggleAdId = useCallback(
    (adId: string) => {
      if (selectedAdIds.includes(adId)) {
        handleAdIdRemove(adId)
      } else {
        onAdIdsChange([...selectedAdIds, adId])
      }
    },
    [selectedAdIds, handleAdIdRemove, onAdIdsChange],
  )

  const handleAdIdClear = useCallback(() => {
    setAdIdInput("")
    setSelectedChannelId(null)
    onAdIdsChange([])
    setIsOpen(false)
  }, [onAdIdsChange])

  const hasActiveFilter = selectedAdIds.length > 0

  return (
    <div className="relative inline-block group" ref={dropdownRef}>
      {/* Icon Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          "relative w-[38px] h-[38px] border rounded-md flex items-center justify-center transition-colors",
          hasActiveFilter
            ? "bg-primary-bg text-primary border-primary hover:bg-primary/10"
            : "bg-white text-slate-700 border-line hover:bg-slate-50",
        )}
      >
        <LuMegaphone className="w-[18px] h-[18px]" />
        {hasActiveFilter && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary text-white text-[0.65rem] rounded-full flex items-center justify-center font-semibold">
            {selectedAdIds.length}
          </span>
        )}
      </button>

      {/* Tooltip */}
      {!isOpen && (
        <p className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2 py-1 bg-slate-900 text-white text-[0.75rem] rounded whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
          {hasActiveFilter ? `Ad IDs: ${selectedAdIds.join(", ")}` : "Lọc theo ID quảng cáo"}
        </p>
      )}

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-[700px] bg-white border border-line rounded-md shadow-lg z-50">
          <ManualInputSection
            adIdInput={adIdInput}
            onInputChange={setAdIdInput}
            onSubmit={handleAdIdSubmit}
            onEscape={() => setIsOpen(false)}
          />

          <div className="p-3">
            <SelectedAdIdsList selectedAdIds={selectedAdIds} onRemove={handleAdIdRemove} />

            {/* Layout 2 cột */}
            <div className="grid grid-cols-2 h-[400px] border border-line">
              {/* Cột trái: Danh sách Ad Channels */}
              <div className="border-r border-line overflow-hidden flex flex-col">
                <div className="p-2 border-b border-line bg-slate-50">
                  <div className="text-[0.75rem] text-slate-600 font-semibold">
                    Tài khoản quảng cáo
                  </div>
                </div>
                <div className="flex-1 overflow-y-scroll custom-scrollbar">
                  <div className="p-2 border-r border-line">
                    <AdChannelList
                      channels={adChannels}
                      selectedChannelId={selectedChannelId}
                      onSelectChannel={handleSelectChannel}
                      isLoading={isLoadingChannels}
                    />
                  </div>
                </div>

              </div>

              {/* Cột phải: Danh sách Ads */}
              <div className="overflow-hidden flex flex-col">
                <div className="p-2 border-b border-line bg-slate-50">
                  <div className="text-[0.75rem] text-slate-600 font-semibold">
                    {selectedChannel ? `Quảng cáo (${selectedChannel.adProviderName})` : "Chọn tài khoản quảng cáo"}
                  </div>
                </div>
                <div className="flex-1 overflow-y-scroll custom-scrollbar">
                  <div className="p-2 min-h-full border-r border-line">
                    {selectedChannelId ? (
                      <AdsList
                        ads={ads}
                        selectedAdIds={selectedAdIds}
                        onToggleAdId={handleToggleAdId}
                        isLoading={isLoadingAds}
                      />
                    ) : (
                      <div className="p-4 text-center text-[0.85rem] text-slate-400">
                        Vui lòng chọn tài khoản quảng cáo
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
