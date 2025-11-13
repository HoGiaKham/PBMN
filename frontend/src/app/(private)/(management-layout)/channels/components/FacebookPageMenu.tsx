"use client"

import { useState } from "react"
import { useGroupChannelChatsQuery } from "@/hooks/queries/useGroupChannelChatQuery"
import ChannelList from "./ChannelList"
import GroupList from "./GroupList"

export default function FacebookPageMenu() {
  const { data: groups, isLoading, refetch } = useGroupChannelChatsQuery()
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const refreshGroups = () => {
    refetch()
  }

  return (
    <div className="space-y-4">
      {/* Danh sách nhóm đã gộp */}
      <GroupList
        groups={groups}
        isLoading={isLoading}
        selectedIds={selectedIds}
        clearSelected={() => setSelectedIds([])}
      />

      {/* Danh sách trang để chọn và gộp */}
      <ChannelList
        selectedIds={selectedIds}
        setSelectedIds={setSelectedIds}
        onGroupCreated={refreshGroups}
      />
    </div>
  )
}
