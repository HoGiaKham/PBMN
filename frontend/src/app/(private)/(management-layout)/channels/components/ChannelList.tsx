"use client"

import { Dispatch, SetStateAction, useMemo, useState } from "react"
import IconButton from "@/components/common/button/IconButton"
import SearchInput from "@/components/common/form/SearchInput"
import { useChannelsQuery } from "@/hooks/queries/useChannelsQuery"
import { FolderCog } from "lucide-react"
import { createGroupChannelChat } from "@/features/group-channel-chat/services/group-channel-chat.service"
import { toast } from "sonner"
import ChannelItem from "./ChannelItem"
import Button from "@/components/common/button/Button"

export interface ChannelListProps {
  onGroupCreated?: () => void
  selectedIds: number[]
  setSelectedIds: Dispatch<SetStateAction<number[]>>
}

export default function ChannelList({
  onGroupCreated,
  selectedIds,
  setSelectedIds,
}: ChannelListProps) {
  const { data: channels } = useChannelsQuery({ isActive: true })

  // ✅ State cho ô tìm kiếm
  const [searchTerm, setSearchTerm] = useState("")

  const toggleSelect = (channelId: number) => {
    setSelectedIds((prev) =>
      prev.includes(channelId) ? prev.filter((id) => id !== channelId) : [...prev, channelId],
    )
  }

  const handleSelectAll = () => {
    setSelectedIds(channels?.map((channel) => channel.id) ?? [])
  }

  const handleGroupPages = async () => {
    if (selectedIds.length === 0) {
      toast.error("Vui lòng chọn ít nhất một trang để gộp")
      return
    }

    const name = prompt("Nhập tên nhóm trang") || "Nhóm trang mới"
    try {
      await createGroupChannelChat({
        name,
        channelIds: selectedIds,
      })
      toast.success("Tạo nhóm trang thành công")
      setSelectedIds([])
      onGroupCreated?.()
    } catch (err) {
      console.error(err)
      toast.error("Có lỗi khi tạo nhóm")
    }
  }

  // ✅ Lọc channels theo searchTerm (theo tên hoặc ID)
  const filteredChannels = useMemo(() => {
    if (!channels) return []
    if (!searchTerm.trim()) return channels

    const lower = searchTerm.toLowerCase()
    return channels.filter(
      (ch) =>
        ch.providerName.toLowerCase().includes(lower) ||
        ch.providerId.toString().toLowerCase().includes(lower),
    )
  }, [channels, searchTerm])

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <SearchInput
            className="w-[400px]"
            placeholder="Tìm kiếm theo tên hoặc ID..."
            defaultValue={searchTerm}
            onChange={(e) => setSearchTerm(e)}
          />
          <p className="text-[0.8rem] font-bold py-1 px-2.5 bg-success-bg text-success rounded">
            {searchTerm.trim()
              ? `Đang hiển thị ${filteredChannels.length} / ${channels?.length ?? 0} trang`
              : `Tổng: ${channels?.length ?? 0} trang đã kết nối`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleSelectAll}>
            Chọn tất cả
          </Button>
          <IconButton
            type="button"
            tabIndex={-1}
            variant={selectedIds.length > 0 ? "primary" : "outline"}
            size="sm"
            onClick={handleGroupPages}
            disabled={selectedIds.length === 0}
          >
            <FolderCog size={16} />
            Gộp trang
          </IconButton>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {filteredChannels.map((item) => (
          <ChannelItem
            key={item.id}
            channel={item}
            isSelected={selectedIds.includes(item.id)}
            onToggleSelect={toggleSelect}
          />
        ))}
      </div>
    </div>
  )
}
