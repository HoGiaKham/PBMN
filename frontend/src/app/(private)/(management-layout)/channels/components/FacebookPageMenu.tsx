"use client"

import { useState } from "react"
import { useGroupChannelChatsQuery } from "@/hooks/queries/useGroupChannelChatQuery"
import ChannelList from "./ChannelList"
import GroupList from "./GroupList"

export default function FacebookPageMenu() {
  const { data: groups, isLoading, refetch } = useGroupChannelChatsQuery()
  const [selectedIds, setSelectedIds] = useState<number[]>([])

  const refreshGroups = () => {
    refetch()
  }

  return (
    <div className="space-y-4">
      {/* Danh sách nhóm đã gộp */}
      <div>
        <GroupList
          groups={groups}
          isLoading={isLoading}
          selectedIds={selectedIds}
          clearSelected={() => setSelectedIds([])}
        />
      </div>

      {/* Danh sách trang để chọn và gộp */}
      <div className="bg-slate-50 p-4 rounded-md border border-line">
        <ChannelList
          selectedIds={selectedIds}
          setSelectedIds={setSelectedIds}
          onGroupCreated={refreshGroups}
        />
      </div>
    </div>
  )
}
