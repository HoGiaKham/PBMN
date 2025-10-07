"use client"

import AvatarGroupChannelChat from "@/components/common/AvatarGroupList"
import Button from "@/components/common/button/Button"
import LinkButton from "@/components/common/button/LinkButton"
import SingleIconButton from "@/components/common/button/SingleIconButton"
import { BaseTextInput } from "@/components/common/form"
import { showToast } from "@/components/common/ToastMessage"
import {
  deleteGroupChannelChat,
  updateGroupChannelChat,
  removeChannelsFromGroup,
  addChannelsToGroup,
} from "@/features/group-channel-chat/services/group-channel-chat.service"
import { GroupChannelChat } from "@/features/group-channel-chat/types/group-channel-chat.type"
import { PencilLine, Trash2, Save, Plus, ExternalLink, MessageCircleMore } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"
import ChannelItem from "./ChannelItem"
import IconButton from "@/components/common/button/IconButton"

interface GroupListProps {
  groups?: GroupChannelChat[]
  isLoading?: boolean
  selectedIds: number[]
  clearSelected: () => void
}

export default function GroupList({
  groups: initialGroups,
  isLoading,
  selectedIds,
  clearSelected,
}: GroupListProps) {
  const [groups, setGroups] = useState<GroupChannelChat[]>(initialGroups || [])
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editingName, setEditingName] = useState("")
  const [selectedGroup, setSelectedGroup] = useState<GroupChannelChat | null>(null)
  const [selectedChannelIds, setSelectedChannelIds] = useState<number[]>([])

  useEffect(() => {
    setGroups(initialGroups || [])
  }, [initialGroups])

  const startEditing = (id: number, currentName: string) => {
    setEditingId(id)
    setEditingName(currentName)
  }

  const handleSave = async (id: number) => {
    if (editingName.trim() === "") return
    try {
      const updated = await updateGroupChannelChat(id, editingName)
      setGroups(prev =>
        prev.map(group => (group.id === id ? { ...group, ...updated } : group))
      )
      if (selectedGroup?.id === id) setSelectedGroup(updated)
      setEditingId(null)
      setEditingName("")
      showToast({
        status: "success",
        title: "Cập nhật nhóm thành công",
        content: `Tên nhóm đã đổi thành ${editingName}`,
        type: "SYSTEM",
      })
    } catch {
      showToast({
        status: "failed",
        title: "Cập nhật nhóm thất bại",
        content: "Không thể đổi tên nhóm, vui lòng thử lại",
        type: "SYSTEM",
      })
    }
  }

  const handleDelete = async (id: number) => {
    const confirmDelete = confirm("Bạn có chắc muốn xóa nhóm này không?")
    if (confirmDelete) {
      try {
        const res = await deleteGroupChannelChat(id)
        if (res.success) {
          showToast({
            status: "success",
            title: "Xóa nhóm thành công",
            content: "Nhóm đã được xóa",
            type: "SYSTEM",
          })
          setGroups(prev => prev.filter(group => group.id !== id))
          if (selectedGroup?.id === id) setSelectedGroup(null)
        }
      } catch {
        showToast({
          status: "failed",
          title: "Xóa nhóm thất bại",
          content: "Không thể xóa nhóm, vui lòng thử lại",
          type: "SYSTEM",
        })
      }
    }
  }

  // ✅ Click vào card → xem/ẩn chi tiết group
  const handleCardClick = (group: GroupChannelChat) => {
    if (editingId) return // khi đang edit không mở/đóng
    setSelectedGroup(prev => (prev?.id === group.id ? null : group))
    setSelectedChannelIds([])
  }

  const toggleSelectChannel = (channelId: number) => {
    setSelectedChannelIds(prev =>
      prev.includes(channelId)
        ? prev.filter(id => id !== channelId)
        : [...prev, channelId]
    )
  }

  const handleAddSelectedChannelsToGroup = async (groupId: number) => {
    if (selectedIds.length === 0) return
    try {
      const updatedGroup = await addChannelsToGroup(groupId, selectedIds)

      setGroups(prev =>
        prev.map(group => (group.id === groupId ? updatedGroup : group))
      )

      if (selectedGroup?.id === groupId) {
        setSelectedGroup(updatedGroup)
      }

      showToast({
        status: "success",
        title: "Thêm channel thành công",
        content: `Đã thêm ${selectedIds.length} channel vào nhóm`,
        type: "SYSTEM",
      })
      clearSelected()
    } catch (error) {
      showToast({
        status: "failed",
        title: "Thêm channel thất bại",
        content: "Không thể thêm channel vào nhóm, vui lòng thử lại",
        type: "SYSTEM",
      })
    }
  }

  const handleRemoveSelectedChannels = async () => {
    if (!selectedGroup || selectedChannelIds.length === 0) return
    const confirmRemove = confirm(`Xóa ${selectedChannelIds.length} channel khỏi nhóm?`)
    if (!confirmRemove) return

    try {
      const res = await removeChannelsFromGroup(selectedGroup.id, selectedChannelIds)
      showToast({
        status: "success",
        title: "Xóa channel thành công",
        content: `Đã xóa ${res.removedIds.length} channel khỏi nhóm`,
        type: "SYSTEM",
      })

      setGroups(prev =>
        prev.map(group =>
          group.id === selectedGroup.id ? { ...res.group } : group
        )
      )
      setSelectedGroup(res.group)
      setSelectedChannelIds([])
    } catch {
      showToast({
        status: "failed",
        title: "Xóa channel thất bại",
        content: "Không thể xóa, vui lòng thử lại",
        type: "SYSTEM",
      })
    }
  }

  if (isLoading) return <p>Đang tải nhóm...</p>

  return (
    <div>
      {(!groups || groups.length === 0) ? (
        <p className="text-sm text-gray-500">Chưa có nhóm nào được tạo</p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4 gap-3">
            {groups.map((group) => (
              <div
                key={group.id}
                className={`bg-white p-2 rounded border cursor-pointer transition hover:border-primary ${selectedGroup?.id === group.id ? "border-primary" : "border-line"
                  }`}
                onClick={() => handleCardClick(group)}
              >
                <div className="mb-2 flex items-center justify-between">
                  <AvatarGroupChannelChat items={group.channels} />
                </div>

                <div className="w-full mb-2">
                  {editingId === group.id ? (
                    <BaseTextInput
                      type="text"
                      value={editingName}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setEditingName(e)}
                      className="border border-line px-1 py-2 rounded text-sm font-semibold focus:outline-none mb-2.5"
                      autoFocus
                    />
                  ) : (
                    <p className="font-semibold">
                      {group.name}
                    </p>
                  )}
                  <p className="text-sm text-gray-600">{group.channels.length} trang</p>
                </div>
                <div className="flex items-center gap-1">
                  <LinkButton href={`/multi-chat/${group.id}`} variant="primary" size="sm">
                    <MessageCircleMore size={16} />
                  </LinkButton>
                  {/* Nút thêm nằm cuối card */}
                  <Button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleAddSelectedChannelsToGroup(group.id)
                    }}
                    disabled={selectedIds.length === 0}
                    size="sm"
                    className="w-full bg-primary text-white text-sm flex justify-center items-center font-semibold !py-3.5 rounded hover:bg-primary/90"
                  >
                    Thêm trang vào nhóm
                  </Button>
                  <div className="flex gap-0.5 ml-1">
                    {editingId === group.id ? (
                      <SingleIconButton
                        title="Lưu"
                        variant="primary"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleSave(group.id)
                        }}
                        icon={<Save size={17} />}
                      />
                    ) : (
                      <SingleIconButton
                        title="Đổi tên nhóm"
                        variant="primary"
                        onClick={(e) => {
                          e.stopPropagation()
                          startEditing(group.id, group.name)
                        }}
                        icon={<PencilLine size={17} />}
                      />
                    )}
                    <SingleIconButton
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDelete(group.id)
                      }}
                      title="Xóa nhóm"
                      variant="danger"
                      icon={<Trash2 size={16} />}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {selectedGroup && (
            <div className="mt-6 bg-white p-4 rounded border border-line">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-base">
                  Danh sách trang của nhóm: {selectedGroup.name}
                </h4>

                <IconButton
                  title="Xóa channel đã chọn khỏi nhóm"
                  variant="danger"
                  onClick={handleRemoveSelectedChannels}
                  disabled={selectedChannelIds.length === 0}
                >
                  <Trash2 size={16} />
                  Xóa {selectedChannelIds.length} trang khỏi nhóm
                </IconButton>
              </div>

              {selectedGroup.channels.length > 0 ? (
                <ul className=" grid grid-cols-4 gap-3 max-h-64 overflow-y-auto custom-scrollbar">
                  {selectedGroup.channels.map((ch) => (
                    <li key={ch.id}>
                      <ChannelItem
                        channel={ch}
                        isSelected={selectedChannelIds.includes(ch.id)}
                        onToggleSelect={toggleSelectChannel}
                        showCheckbox
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-500 italic">
                  Nhóm này không có channel nào
                </p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
