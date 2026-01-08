"use client"

import { useEffect, useState, useMemo } from "react"
import { useQuery, useMutation } from "@tanstack/react-query"
import Image from "next/image"
import Modal from "@/components/common/modal/Modal"
import { LuCircleCheck, LuUser, LuUserCheck, LuSearch, LuLock } from "react-icons/lu"
import { showToast } from "@/components/common/ToastMessage"
import { getChannelConnectedUsers, transferChannelOwner } from "@/features/telesales/services/telesales-flow-assignment.service"
import type { ChannelLookupResponse } from "@/features/telesales/types"
import { getFacebookPictureUrl } from "@/lib/server/getFacebookPublic"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"

interface Props {
  channel: ChannelLookupResponse
  onClose: () => void
  onSuccess: () => void
}

const removeAccents = (str: string) => {
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
}

export default function ConfigureChannelModal({ channel, onClose, onSuccess }: Props) {
  const [selectedUserId, setSelectedUserId] = useState<string>("")
  const [searchKeyword, setSearchKeyword] = useState("")
  const currentUserId = useAuthStore((s) => s.currentUser?.id)
  const { data: users, isLoading } = useQuery({
    queryKey: ["channel-users", channel.id],
    queryFn: () => getChannelConnectedUsers(channel.id),
    staleTime: 0,
  })

  const isCurrentUserOwner = useMemo(() => {
    if (!users || !currentUserId) return false
    return users.some((u: any) => u.userId === currentUserId && u.isOwner)
  }, [users, currentUserId])

  useEffect(() => {
    if (users) {
      const currentOwner = users.find((u: any) => u.isOwner)
      if (currentOwner) setSelectedUserId(currentOwner.userId)
    }
  }, [users])

  const filteredUsers = useMemo(() => {
    if (!users) return []
    if (!searchKeyword.trim()) return users

    const query = removeAccents(searchKeyword.toLowerCase().trim())
    return users.filter((u: any) => {
      const name = removeAccents((u.fullName || "").toLowerCase())
      const username = (u.username || "").toLowerCase()
      return name.includes(query) || username.includes(query)
    })
  }, [users, searchKeyword])

  const mutation = useMutation({
    mutationFn: (newOwnerId: string) => transferChannelOwner(channel.id, newOwnerId),
    onSuccess: () => {
      showToast({ status: "success", title: "Thành công", content: "Đã cập nhật người sở hữu (Ad Owner)!" })
      onSuccess()
      onClose()
    },
    onError: (err: any) => {
      showToast({ status: "failed", title: "Lỗi", content: err?.message || "Không thể cập nhật" })
    },
  })

  const handleSave = () => {
    if (!selectedUserId) return
    mutation.mutate(selectedUserId)
  }

  return (
    <Modal title="Cấu hình người sở hữu (Ad Owner)" isOpen={true} onClose={onClose}>
      <div className="p-5 w-[550px] max-w-full bg-white text-slate-800">
        
        <div className="flex gap-4 items-center bg-slate-50 p-4 rounded-lg border border-slate-200 mb-5 shadow-sm">
          <div className="shrink-0 bg-white p-0.5 rounded border border-slate-200">
             <Image
                src={getFacebookPictureUrl(channel.providerId, "normal")}
                alt="ava"
                width={48} height={48}
                className="rounded object-cover"
                unoptimized
                onError={(e) => (e.target as HTMLImageElement).src = "/images/avatar-placeholder.png"}
              />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-sm text-slate-900 truncate" title={channel.providerName}>
                {channel.providerName}
            </h4>
            <div className="flex items-center gap-2 mt-1">
                 <span className="text-[11px] text-slate-500 font-mono border border-slate-200 bg-white px-1 rounded">
                   ID: {channel.providerId}
                 </span>
            </div>
          </div>
        </div>

        {!isLoading && !isCurrentUserOwner && (
          <div className="mb-4 bg-orange-50 text-orange-700 text-xs px-3 py-2 rounded border border-orange-100 flex items-center gap-2">
            <LuLock className="shrink-0" />
            <span>Bạn chỉ có quyền xem. Chỉ <strong>Ad Owner hiện tại</strong> mới có thể chuyển quyền.</span>
          </div>
        )}

        <div className="mb-4">
          <div className="flex items-end justify-between mb-2">
             <div className="text-xs font-bold text-slate-600 uppercase tracking-wide">
                Nhân viên kết nối <span className="font-normal text-slate-400">({filteredUsers.length})</span>
             </div>
             
             <div className="relative group">
                <input 
                    type="text"
                    value={searchKeyword}
                    onChange={(e) => setSearchKeyword(e.target.value)}
                    placeholder="Tìm nhân viên..."
                    className="w-[180px] text-xs py-1.5 pl-7 pr-2 border border-slate-300 rounded 
                    outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all 
                    placeholder:text-slate-400 bg-white"
                />
                <LuSearch className="absolute left-2 top-1.5 text-slate-400 w-3.5 h-3.5 group-focus-within:text-blue-500" />
             </div>
          </div>
          
          <div className="border border-slate-200 rounded-lg overflow-hidden h-[300px] bg-white relative flex flex-col">
            {isLoading ? (
               <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-xs gap-2">
                  <div className="w-5 h-5 border-2 border-slate-200 border-t-blue-500 rounded-full animate-spin"></div>
                  Đang tải...
               </div>
            ) : filteredUsers.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400 gap-2 bg-slate-50/20">
                 <LuUser size={28} className="opacity-20"/>
                 <span className="text-xs">
                    {searchKeyword ? "Không tìm thấy kết quả." : "Chưa có nhân viên kết nối."}
                 </span>
              </div>
            ) : (
              <div className="overflow-y-auto custom-scrollbar flex-1 p-1 space-y-0.5">
                {filteredUsers.map((user: any) => {
                   const isSelected = selectedUserId === user.userId;
                   const isDisabled = !isCurrentUserOwner;

                   return (
                    <label
                      key={user.userId}
                      className={`
                        flex items-center justify-between p-2.5 rounded transition-all border border-transparent
                        ${isDisabled ? "cursor-default opacity-80" : "cursor-pointer"}
                        ${isSelected 
                            ? "bg-blue-50 border-blue-100" 
                            : (isDisabled ? "" : "hover:bg-slate-50 border-transparent")}
                      `}
                    >
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className={`
                            w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-all
                            ${isSelected 
                                ? "border-blue-600 bg-blue-600" 
                                : (isDisabled ? "border-slate-200 bg-slate-100" : "border-slate-300 bg-white")}
                        `}>
                            {isSelected && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                            <input
                              type="radio"
                              name="owner"
                              value={user.userId}
                              checked={isSelected}
                              onChange={() => setSelectedUserId(user.userId)}
                              disabled={isDisabled}
                              className="hidden" 
                            />
                        </div>
                        
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-700 flex items-center gap-2 truncate">
                            {user.fullName || user.username}
                            {user.isOwner && (
                              <span className="shrink-0 text-[10px] bg-orange-50 text-orange-600 px-1.5 py-0.5 rounded 
                              font-bold border border-orange-100 flex items-center gap-1">
                                <LuUserCheck size={10}/> Owner
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">{user.username}</div>
                        </div>
                      </div>
                      
                      {isSelected && <LuCircleCheck className="text-blue-600 shrink-0" size={16} />}
                    </label>
                   )
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
          <button 
            onClick={onClose} 
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-md transition-colors bg-white border border-transparent hover:border-slate-200"
          >
            {isCurrentUserOwner ? "Hủy bỏ" : "Đóng"}
          </button>
          
          {isCurrentUserOwner && (
            <button
                onClick={handleSave}
                disabled={!selectedUserId || mutation.isPending}
                className="px-5 py-2 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-md flex 
                items-center gap-2 disabled:opacity-50 transition-all shadow-sm active:scale-95"
            >
                {mutation.isPending ? (
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                <LuUserCheck size={15}/>
                )}
                Lưu thay đổi
            </button>
          )}
        </div>
      </div>
    </Modal>
  )
}