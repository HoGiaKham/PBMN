"use client"

import Button from "@/components/common/button/Button"
import IconButton from "@/components/common/button/IconButton"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import SearchInput from "@/components/common/form/SearchInput"
import { showToast } from "@/components/common/ToastMessage"
import { createGroupChannelChat } from "@/features/group-channel-chat/services/group-channel-chat.service"
import { useAccountsQuery } from "@/hooks/queries/useAccountsQuery"
import { useChannelsQuery } from "@/hooks/queries/useChannelsQuery"
import { useMemo, useState } from "react"
import type { Dispatch, SetStateAction } from "react"
import { LuFolderCog as FolderCog } from "react-icons/lu"
import ChannelItem from "./ChannelItem"

export interface ChannelListProps {
  onGroupCreated?: () => void
  selectedIds: string[]
  setSelectedIds: Dispatch<SetStateAction<string[]>>
}

export default function ChannelList({
  onGroupCreated,
  selectedIds,
  setSelectedIds,
}: ChannelListProps) {
  const { data: channels } = useChannelsQuery({ isActive: true })
  const { data: accounts } = useAccountsQuery()

  // ✅ State cho ô tìm kiếm
  const [searchTerm, setSearchTerm] = useState("")
  // ✅ State cho filter theo account (null = tất cả)
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null)

  // ✅ Lọc channels theo searchTerm và selectedAccountId
  const filteredChannels = useMemo(() => {
    if (!channels) return []

    let result = channels

    // Filter theo account nếu có chọn
    if (selectedAccountId !== null) {
      result = result.filter((ch) =>
        ch.accountChannels?.some((ac) => ac.accountId === selectedAccountId),
      )
    }

    // Filter theo search term
    if (searchTerm.trim()) {
      const lower = searchTerm.toLowerCase()
      result = result.filter(
        (ch) =>
          ch.providerName.toLowerCase().includes(lower) ||
          ch.providerId.toString().toLowerCase().includes(lower),
      )
    }

    return result
  }, [channels, searchTerm, selectedAccountId])

  const toggleSelect = (channelId: string) => {
    setSelectedIds((prev) =>
      prev.includes(channelId) ? prev.filter((id) => id !== channelId) : [...prev, channelId],
    )
  }

  // ✅ Kiểm tra xem có đang chọn tất cả (các channel đã filter) hay không
  const isAllSelected = useMemo(() => {
    if (!filteredChannels || filteredChannels.length === 0) return false
    return filteredChannels.every((channel) => selectedIds.includes(channel.id))
  }, [filteredChannels, selectedIds])

  const handleSelectAll = () => {
    if (isAllSelected) {
      // Nếu đã chọn tất cả → Bỏ chọn tất cả (chỉ bỏ các channel đã filter)
      const filteredIds = new Set(filteredChannels.map((ch) => ch.id))
      setSelectedIds((prev) => prev.filter((id) => !filteredIds.has(id)))
    } else {
      // Nếu chưa chọn tất cả → Chọn tất cả (chỉ các channel đã filter)
      const newIds = filteredChannels.map((ch) => ch.id)
      setSelectedIds((prev) => {
        const uniqueIds = new Set([...prev, ...newIds])
        return Array.from(uniqueIds)
      })
    }
  }

  const handleGroupPages = async () => {
    if (selectedIds.length === 0) {
      showToast({
        status: "failed",
        title: "Tạo nhóm thất bại",
        content: "Vui lòng chọn ít nhất một trang để gộp",
      })
      return
    }

    const name = prompt("Nhập tên nhóm trang") || "Nhóm trang mới"
    try {
      await createGroupChannelChat({
        name,
        channelIds: selectedIds,
      })
      showToast({
        status: "success",
        title: "Tạo nhóm thành công",
        content: `Nhóm ${name} đã được tạo thành công`,
      })
      setSelectedIds([])
      onGroupCreated?.()
    } catch {
      showToast({
        status: "failed",
        title: "Có lỗi khi tạo nhóm",
        content: "Vui lòng thử lại sau",
      })
    }
  }

  return (
    <div className="bg-slate-50 p-4 rounded-md border border-line">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Dropdown filter theo Account */}
          <DefaultSelectDropdown
            options={accounts ?? []}
            getLabel={(account) =>
              account.providerAccountName ||
              account.providerAccountEmail ||
              `Account #${account.id}`
            }
            getValue={(account) => account.id}
            placeholder="Chọn tài khoản"
            value={selectedAccountId}
            label="Tài khoản"
            onChange={(account) => setSelectedAccountId(account?.id ?? null)}
            allowClear={true}
            clearLabel="Tất cả"
            className="max-w-[250px] min-w-[250px] font-semibold"
          />

          <SearchInput
            className="max-w-[400px] min-w-[400px]"
            placeholder="Tìm kiếm theo tên hoặc ID..."
            defaultValue={searchTerm}
            onChange={(e) => setSearchTerm(e)}
          />
          <p className="text-[0.8rem] font-bold py-1 px-2.5 bg-success-bg text-success rounded min-w-max">
            {searchTerm.trim() || selectedAccountId !== null
              ? `Đang hiển thị ${filteredChannels.length} / ${channels?.length ?? 0} trang`
              : `Tổng: ${channels?.length ?? 0} trang đã kết nối`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={isAllSelected ? "primary" : "outline"}
            size="sm"
            onClick={handleSelectAll}
          >
            {isAllSelected ? "Bỏ chọn tất cả" : "Chọn tất cả"}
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-3">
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
