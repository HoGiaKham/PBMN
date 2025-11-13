"use client"

import IconButton from "@/components/common/button/IconButton"
import { showToast } from "@/components/common/ToastMessage"
import { Channel } from "@/features/channel/types"
import { useEffect, useMemo, useState } from "react"
import { LuArrowLeftRight as Sync } from "react-icons/lu"
import clsx from "clsx"
import Image from "next/image"
import { getFacebookPictureUrl } from "@/lib/server/getFacebookPublic"
import { BsChatSquareText, BsTags } from "react-icons/bs"
import { useQuery } from "@tanstack/react-query"
import { getTagsByChannelId, syncTags } from "@/features/conversation-tags/services/tag.service"
import {
  getQuickReplyTemplatesByChannelId,
  syncTemplates,
} from "@/features/conversation-quick-reply-template/services/quick-reply-template.service"
import TagsSyncList from "./TagsSyncList"
import TemplatesSyncList from "./TemplatesSyncList"
import SearchInput from "@/components/common/form/SearchInput"
import { MdSync } from "react-icons/md"

interface Props {
  channel: Channel
  allChannels: Channel[]
}

type SyncType = "tags" | "templates"

export default function SyncTab({ channel, allChannels }: Props) {
  const [selectedDestChannelIds, setSelectedDestChannelIds] = useState<string[]>([])
  const [syncType, setSyncType] = useState<SyncType>("tags")
  const [syncing, setSyncing] = useState(false)
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
  const [selectedTemplateIds, setSelectedTemplateIds] = useState<string[]>([])
  const [replaceExisting, setReplaceExisting] = useState(false)
  const [syncExact, setSyncExact] = useState(false)
  const [channelSearch, setChannelSearch] = useState("")

  // Filter out current channel and get available channels for destination
  const availableChannels = useMemo(
    () => allChannels.filter((ch) => ch.id !== channel.id),
    [allChannels, channel.id],
  )

  // Filter channels based on search
  const filteredChannels = useMemo(() => {
    if (!channelSearch.trim()) return availableChannels

    const searchLower = channelSearch.toLowerCase().trim()
    return availableChannels.filter(
      (ch) =>
        ch.providerName.toLowerCase().includes(searchLower) ||
        ch.providerId.toLowerCase().includes(searchLower),
    )
  }, [availableChannels, channelSearch])

  // Fetch tags from current channel (source)
  const { data: sourceTags = [], isLoading: tagsLoading } = useQuery({
    queryKey: ["tags", channel.id],
    queryFn: () => getTagsByChannelId(channel.id),
    enabled: syncType === "tags",
  })

  // Fetch templates from current channel (source)
  const { data: sourceTemplates = [], isLoading: templatesLoading } = useQuery({
    queryKey: ["templates", channel.id],
    queryFn: () => getQuickReplyTemplatesByChannelId(channel.id),
    enabled: syncType === "templates",
  })

  // Reset selections when changing sync type
  useEffect(() => {
    setSelectedTagIds([])
    setSelectedTemplateIds([])
  }, [syncType])

  const handleToggleTag = (tagId: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId],
    )
  }

  const handleToggleTemplate = (templateId: string) => {
    setSelectedTemplateIds((prev) =>
      prev.includes(templateId) ? prev.filter((id) => id !== templateId) : [...prev, templateId],
    )
  }

  const handleSelectAllTags = () => {
    if (selectedTagIds.length === sourceTags.length) {
      setSelectedTagIds([])
    } else {
      setSelectedTagIds(sourceTags.map((t) => String(t.id)))
    }
  }

  const handleSelectAllTemplates = () => {
    if (selectedTemplateIds.length === sourceTemplates.length) {
      setSelectedTemplateIds([])
    } else {
      setSelectedTemplateIds(sourceTemplates.map((t) => t.id))
    }
  }

  const handleToggleDestChannel = (channelId: string) => {
    setSelectedDestChannelIds((prev) =>
      prev.includes(channelId) ? prev.filter((id) => id !== channelId) : [...prev, channelId],
    )
  }

  const handleSelectAllDestChannels = () => {
    if (selectedDestChannelIds.length === availableChannels.length) {
      setSelectedDestChannelIds([])
    } else {
      setSelectedDestChannelIds(availableChannels.map((ch) => String(ch.id)))
    }
  }

  const handleSync = async () => {
    if (selectedDestChannelIds.length === 0) {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: "Vui lòng chọn ít nhất một trang đích",
      })
      return
    }

    if (syncType === "tags" && selectedTagIds.length === 0) {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: "Vui lòng chọn ít nhất một thẻ để đồng bộ",
      })
      return
    }

    if (syncType === "templates" && selectedTemplateIds.length === 0) {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: "Vui lòng chọn ít nhất một mẫu tin nhắn để đồng bộ",
      })
      return
    }

    setSyncing(true)
    try {
      if (syncType === "tags") {
        const result = await syncTags({
          sourceChannelId: channel.id,
          tagIds: selectedTagIds,
          destinationChannelIds: selectedDestChannelIds,
          replaceExisting,
          syncExact,
        })

        showToast({
          status: "success",
          title: "Thành công",
          content: syncExact
            ? `Đã đồng bộ hoàn toàn ${result.summary.created + result.summary.updated} thẻ sang ${selectedDestChannelIds.length} trang`
            : `Đã đồng bộ ${result.summary.created} thẻ mới, cập nhật ${result.summary.updated} thẻ, bỏ qua ${result.summary.skipped} thẻ sang ${selectedDestChannelIds.length} trang`,
        })
      } else {
        const result = await syncTemplates({
          sourceChannelId: channel.id,
          templateIds: selectedTemplateIds,
          destinationChannelIds: selectedDestChannelIds,
          replaceExisting,
          syncExact,
        })

        showToast({
          status: "success",
          title: "Thành công",
          content: `Đã đồng bộ ${result.summary.created} mẫu tin nhắn, tạo ${result.summary.topicsCreated} chủ đề mới sang ${selectedDestChannelIds.length} trang`,
        })
      }

      // Reset selections
      setSelectedTagIds([])
      setSelectedTemplateIds([])
      setSelectedDestChannelIds([])
      setReplaceExisting(false)
      setSyncExact(false)
    } catch (error) {
      console.error("Sync failed:", error)
      showToast({
        status: "failed",
        title: "Lỗi",
        content: "Đồng bộ thất bại. Vui lòng thử lại.",
      })
    } finally {
      setSyncing(false)
    }
  }

  return (
    <div className="p-3 space-y-3">
      {/* Header */}
      <div>
        <h1 className="text-base font-bold text-slate-800">Đồng bộ nội dung</h1>
        <p className="text-[0.8rem] text-slate-500 mt-1">
          Sao chép thẻ hội thoại và mẫu tin nhắn từ trang khác
        </p>
      </div>

      <div className="bg-white rounded-lg border border-line p-3">
        {/* Sync Type Selection */}
        <div className="mb-6">
          <div className="flex gap-3">
            <button
              onClick={() => setSyncType("tags")}
              className={clsx(
                "flex-1 px-4 py-3 rounded-df border-2 transition-all duration-200 flex items-center gap-2.5 justify-center font-semibold text-[0.9rem]",
                syncType === "tags"
                  ? "border-primary bg-primary-bg text-primary"
                  : "border-line bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50",
              )}
            >
              <BsTags className="w-4.5 h-4.5" />
              <span>Thẻ hội thoại</span>
            </button>

            <button
              onClick={() => setSyncType("templates")}
              className={clsx(
                "flex-1 px-4 py-3 rounded-df border-2 transition-all duration-200 flex items-center gap-2.5 justify-center font-semibold text-[0.9rem]",
                syncType === "templates"
                  ? "border-primary bg-primary-bg text-primary"
                  : "border-line bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50",
              )}
            >
              <BsChatSquareText className="w-4.5 h-4.5" />
              <span>Mẫu tin nhắn</span>
            </button>
          </div>
        </div>

        {/* Channels Selection */}
        <div className="grid grid-cols-[1fr_100px_1fr] items-start gap-4">
          {/* Source Channel (Left) - Current channel, readonly */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-3">
              Trang nguồn (hiện tại)
            </label>
            <div className="relative">
              <div className="w-full flex items-center justify-start text-left gap-6 p-2 rounded-md bg-slate-50 border border-line">
                <div className="flex-1 flex items-start gap-3">
                  <Image
                    src={getFacebookPictureUrl(channel.providerId)}
                    alt={channel.providerName}
                    width={40}
                    height={40}
                    className="min-w-[40px] min-h-[40px] max-w-[40px] max-h-[40px] rounded-md object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <h2 className="select-none text-[0.85rem] font-semibold text-slate-800 line-clamp-1">
                      {channel.providerName}
                    </h2>
                    <p className="select-none text-[0.725rem] mt-1 text-slate-500">
                      ID: {channel.providerId}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center pt-8">
            <div className="w-14 h-14 rounded-full bg-slate-100 border-4 border-white flex items-center justify-center shadow-lg">
              <Sync size={18} className="text-slate-700" />
            </div>
          </div>

          {/* Destination Channels (Right) - Multiple selection */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="block text-sm font-semibold text-slate-700">
                Trang đích (chọn một hoặc nhiều)
              </label>
              {availableChannels.length > 0 && (
                <button
                  onClick={handleSelectAllDestChannels}
                  className="text-sm text-primary hover:underline"
                >
                  {selectedDestChannelIds.length === availableChannels.length
                    ? "Bỏ chọn tất cả"
                    : "Chọn tất cả"}
                </button>
              )}
            </div>

            {/* Search Input */}
            {availableChannels.length > 0 && (
              <div className="mb-3">
                <SearchInput
                  placeholder="Tìm kiếm theo tên hoặc ID..."
                  onChange={setChannelSearch}
                  debounceDelay={300}
                  className="w-full"
                />
              </div>
            )}

            <div className="border border-line rounded-df max-h-[200px] overflow-y-auto">
              {availableChannels.length === 0 ? (
                <div className="p-4 text-center text-slate-500 text-sm">
                  Không có trang nào khác
                </div>
              ) : filteredChannels.length === 0 ? (
                <div className="p-4 text-center text-slate-500 text-sm">
                  Không tìm thấy trang nào
                </div>
              ) : (
                <div className="divide-y divide-line">
                  {filteredChannels.map((ch) => (
                  <label
                    key={ch.id}
                      className="flex items-center gap-3 p-2 hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <input
                        type="checkbox"
                      checked={selectedDestChannelIds.includes(String(ch.id))}
                      onChange={() => handleToggleDestChannel(String(ch.id))}
                        className="w-4 h-4 accent-primary cursor-pointer flex-shrink-0"
                      />
                      <Image
                        src={getFacebookPictureUrl(ch.providerId)}
                        alt={ch.providerName}
                        width={32}
                        height={32}
                        className="min-w-[32px] min-h-[32px] max-w-[32px] max-h-[32px] rounded object-cover flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <h3 className="text-[0.8rem] font-semibold text-slate-800 line-clamp-1">
                          {ch.providerName}
                        </h3>
                        <p className="text-[0.7rem] text-slate-500 line-clamp-1">
                          ID: {ch.providerId}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Items Selection List */}
        {selectedDestChannelIds.length > 0 && (
          <div className="mt-6 pt-6 border-t border-line">
            <label className="block text-sm font-semibold text-slate-700 mb-3">
              {syncType === "tags" ? "Chọn thẻ cần đồng bộ" : "Chọn mẫu tin nhắn cần đồng bộ"}
            </label>

            {/* Tags List */}
            {syncType === "tags" && (
              <TagsSyncList
                tags={sourceTags}
                selectedTagIds={selectedTagIds}
                onToggleTag={handleToggleTag}
                onSelectAll={handleSelectAllTags}
                loading={tagsLoading}
              />
            )}

            {/* Templates List */}
            {syncType === "templates" && (
              <TemplatesSyncList
                templates={sourceTemplates}
                selectedTemplateIds={selectedTemplateIds}
                onToggleTemplate={handleToggleTemplate}
                onSelectAll={handleSelectAllTemplates}
                loading={templatesLoading}
              />
            )}

            {/* Sync Options */}
            {(syncType === "tags" ? selectedTagIds.length > 0 : selectedTemplateIds.length > 0) && (
              <div className="mt-4 space-y-3">
                <div className="p-3 bg-slate-50 rounded-lg">
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={syncExact}
                      onChange={(e) => {
                        setSyncExact(e.target.checked)
                        if (e.target.checked) {
                          setReplaceExisting(false) // Tự động tắt replaceExisting khi bật syncExact
                        }
                      }}
                      className="w-4 h-4 accent-primary cursor-pointer mt-0.5"
                    />
                    <div className="flex-1">
                      <span className="text-sm font-semibold text-slate-700 block">
                        Đồng bộ hoàn toàn (Khuyến nghị)
                      </span>
                      <span className="text-xs text-slate-500 mt-1 block">
                        {syncType === "tags"
                          ? "Xóa tất cả thẻ cũ trong trang đích và tạo mới giống hệt trang nguồn"
                          : "Xóa tất cả mẫu tin nhắn cũ trong trang đích và tạo mới giống hệt trang nguồn"}
                      </span>
                    </div>
                  </label>
                </div>

                {!syncExact && (
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={replaceExisting}
                        onChange={(e) => setReplaceExisting(e.target.checked)}
                        className="w-4 h-4 accent-primary cursor-pointer mt-0.5"
                      />
                      <div className="flex-1">
                        <span className="text-sm font-semibold text-slate-700 block">
                          Cập nhật trùng tên
                        </span>
                        <span className="text-xs text-slate-500 mt-1 block">
                          {syncType === "tags"
                            ? "Cập nhật màu sắc cho thẻ trùng tên, bỏ qua nếu không chọn"
                            : "Tính năng dành cho tương lai"}
                        </span>
                      </div>
                    </label>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Sync Button */}
        <div className="mt-6 pt-6 border-t border-line">
          <IconButton
            onClick={handleSync}
            variant="primary"
            size="md"
            disabled={
              selectedDestChannelIds.length === 0 ||
              syncing ||
              (syncType === "tags" ? selectedTagIds.length === 0 : selectedTemplateIds.length === 0)
            }
            className="w-full !rounded-md"
          >
            {syncing ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span className="text-white font-bold">Đang đồng bộ...</span>
              </>
            ) : (
              <>
                <MdSync size={18} />
                <span className="text-white font-bold">
                  Đồng bộ{" "}
                  {syncType === "tags"
                    ? `${selectedTagIds.length} thẻ`
                    : `${selectedTemplateIds.length} mẫu`}{" "}
                  sang {selectedDestChannelIds.length} trang
                </span>
              </>
            )}
          </IconButton>
          {selectedDestChannelIds.length > 0 && (
            <p className="text-center text-sm text-slate-500 mt-3">
              Nội dung sẽ được sao chép từ <strong>{channel.providerName}</strong> sang{" "}
              <strong>{selectedDestChannelIds.length} trang đã chọn</strong>
            </p>
          )}
        </div>

        {/* Warning */}
        <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
          <div className="flex gap-3">
            <span className="text-2xl flex-shrink-0">⚠️</span>
            <div>
              <p className="font-semibold text-amber-900 text-sm mb-1">Lưu ý quan trọng</p>
              <ul className="text-sm text-amber-800 space-y-1 list-disc list-inside">
                <li>
                  <strong>Đồng bộ hoàn toàn:</strong> Xóa toàn bộ dữ liệu cũ trong trang đích và tạo
                  mới giống trang nguồn
                </li>
                <li>
                  <strong>Cập nhật trùng tên:</strong> Chỉ cập nhật các mục trùng tên, bỏ qua nếu
                  không chọn
                </li>
                <li>
                  <strong>Không chọn:</strong> Chỉ thêm mục mới, bỏ qua mục đã tồn tại
                </li>
                <li className="text-red-700 font-semibold">Quá trình đồng bộ không thể hoàn tác</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
