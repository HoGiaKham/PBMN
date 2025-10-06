"use client"

import { useGroupChannelChatsQuery } from "@/hooks/queries/useGroupChannelChatQuery"
import ChannelList from "./ChannelList"
import GroupList from "./GroupList"

export default function FacebookPageMenu() {
  const { data: groups, isLoading, refetch } = useGroupChannelChatsQuery()

  const refreshGroups = () => {
    refetch();
  }

  return (
    <div className="space-y-4">
      {/* Danh sách nhóm đã gộp */}
      <div>
        <GroupList groups={groups} isLoading={isLoading} />
      </div>

      {/* Danh sách trang để chọn và gộp */}
      <div className="bg-slate-50 p-4 rounded-md border border-line">
        <ChannelList onGroupCreated={refreshGroups} />
      </div>
    </div>
  )
}
