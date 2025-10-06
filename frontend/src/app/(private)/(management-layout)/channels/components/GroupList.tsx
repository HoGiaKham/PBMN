"use client"

import { GroupChannelChat } from "@/features/group-channel-chat/types/group-channel-chat.type"
import Link from "next/link"


interface GroupListProps {
  groups?: GroupChannelChat[]
  isLoading?: boolean
}

export default function GroupList({ groups, isLoading }: GroupListProps) {
  if (isLoading) {
    return <p>Đang tải nhóm...</p>
  }

  if (!groups || groups.length === 0) {
    return <p className="text-sm text-gray-500">Chưa có nhóm nào được tạo</p>
  }

  return (
    <div>
      <h3 className="text-base font-semibold mb-3">Danh sách nhóm đã gộp</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {groups.map((group) => (
          <div
            key={group.id}
            className="flex items-center justify-between bg-white p-2 rounded border border-line hover:border-primary"
          >
            <div>
              <Link
                href={`/multi-chat/${group.id}`}
                className="font-semibold">
                {group.name}
              </Link>
              <p className="text-sm text-gray-600">{group.channels.length} trang</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
