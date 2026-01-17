"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import { showToast } from "@/components/common/ToastMessage"
import Modal from "@/components/common/modal/Modal"
import type { ManagedChannelDto } from "@/features/telesales/types"
import { LuUserCheck, LuUser, LuCheck } from "react-icons/lu"
import { getFacebookPictureUrl } from "@/lib/server/getFacebookPublic"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import type { ChannelConnectedUser } from "@/features/telesales/types"
import { getChannelConnectedUsers, transferChannelOwner } from "@/features/channel/services/channel-service"
interface UserOption {
  id: string
  name: string
  username?: string
  isOwner: boolean
}

interface Props {
  channel: ManagedChannelDto
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export default function ChangeOwnerModal({ channel, open, onOpenChange, onSuccess }: Props) {
  const [selectedUserId, setSelectedUserId] = useState("")
  const queryClient = useQueryClient()

const { data: users = [], isLoading } = useQuery({
    queryKey: ['channel-connected-users', channel.id],
    queryFn: () => getChannelConnectedUsers(channel.id),
    enabled: open && !!channel.id,
    staleTime: 1000 * 60 * 5,
    select: (data: ChannelConnectedUser[]): UserOption[] => data.map((u) => ({
      id: u.userId,
      name: u.fullName || u.username || "User", 
      username: u.username,
      isOwner: u.isOwner,
    }))
  })

  useEffect(() => {
    if (!open) {
      setSelectedUserId("")
    }
  }, [open])

  useEffect(() => {
    if (users.length > 0 && !selectedUserId) {
      const currentOwner = users.find(u => u.isOwner)
      if (currentOwner) setSelectedUserId(currentOwner.id)
    }
  }, [open, users, selectedUserId])

  const transferMutation = useMutation({
    mutationFn: (newUserId: string) => transferChannelOwner(channel.id, newUserId),
    onSuccess: () => {
      showToast({ status: "success", title: "Thành công", content: "Đã cập nhật quyền Ad Owner!" })
      
      queryClient.invalidateQueries({ queryKey: ['channel-connected-users', channel.id] })
      
      onSuccess()
      onOpenChange(false)
    },
    onError: (err: any) => {
      showToast({ status: "failed", title: "Lỗi", content: err?.message || "Chuyển quyền thất bại" })
    }
  })

  const handleTransfer = () => {
    if (!selectedUserId) return
    transferMutation.mutate(selectedUserId)
  }

  const isSubmitting = transferMutation.isPending

  const selectedUser = users.find(u => u.id === selectedUserId)
  const isSelectingSelf = selectedUser?.isOwner

  return (
    <Modal title="Chuyển quyền Ad Owner" isOpen={open} onClose={() => onOpenChange(false)}>
      <div className="p-5 w-[500px] max-w-full bg-white text-slate-800">
        <div className="flex gap-4 items-center bg-slate-50 p-4 rounded-lg border border-slate-200 mb-5 shadow-sm">
             <div className="shrink-0 bg-white p-0.5 rounded border border-slate-200">
              <Image 
                src={getFacebookPictureUrl(channel.providerId, "normal")} 
                alt="ava" width={48} height={48} className="rounded object-cover" 
                onError={(e) => (e.target as HTMLImageElement).src = "/images/avatar-placeholder.png"}
              />
             </div>
             <div className="flex-1 min-w-0">
               <h4 className="font-bold text-base text-slate-900 truncate">{channel.providerName}</h4>
               <span className="text-[11px] text-slate-500 font-mono border border-slate-200 bg-white px-1 rounded">ID: {channel.providerId}</span>
             </div>
        </div>

        <div className="mb-4">
          <div className="text-xs font-bold text-slate-600 uppercase tracking-wide mb-2">
             Chọn nhân viên thay thế ({users.length})
          </div>
          
          <div className="border border-slate-200 rounded-lg overflow-hidden h-[250px] bg-white relative flex flex-col">
            {isLoading ? (
               <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-xs gap-2">
                  <div className="w-5 h-5 border-2 border-slate-200 border-t-blue-500 rounded-full animate-spin"></div>
                  Đang tải danh sách...
               </div>
            ) : users.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400 gap-2 bg-slate-50/20">
                 <LuUser size={28} className="opacity-20"/>
                 <span className="text-xs">Chưa có nhân viên kết nối.</span>
              </div>
            ) : (
              <div className="overflow-y-auto custom-scrollbar flex-1 p-1 space-y-0.5">
                {users.map((user) => {
                   const isSelected = selectedUserId === user.id;
                   return (
                    <label key={user.id} className={`flex items-center justify-between p-2.5 rounded cursor-pointer transition-all border border-transparent ${isSelected ? "bg-blue-50 border-blue-100" : "hover:bg-slate-50 border-transparent"}`}>
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-all ${isSelected ? "border-blue-600 bg-blue-600" : "border-slate-300 bg-white"}`}>
                            {isSelected && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                            <input type="radio" name="newOwner" value={user.id} checked={isSelected} onChange={() => setSelectedUserId(user.id)} className="hidden" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-700 flex items-center gap-2 truncate">
                            {user.name}
                            {user.isOwner && <span className="shrink-0 text-[10px] bg-orange-50 text-orange-600 px-1.5 py-0.5 rounded font-bold border border-orange-100 flex items-center gap-1"><LuUserCheck size={10}/> Hiện tại</span>}
                          </div>
                          {user.username && <div className="text-[11px] text-slate-400 truncate">{user.username}</div>}
                        </div>
                      </div>
                      {isSelected && <LuCheck className="text-blue-600 shrink-0" size={16} />}
                    </label>
                   )
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
          <button 
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-md transition-colors bg-white border border-transparent hover:border-slate-200"
          >
            Hủy bỏ
          </button>
          <button
            onClick={handleTransfer}
            disabled={!selectedUserId || isSubmitting || isSelectingSelf}
            className="px-5 py-2 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-md flex items-center gap-2 disabled:opacity-50 transition-all shadow-sm active:scale-95"
          >
            {isSubmitting ? (
               <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
               <LuUserCheck size={15}/>
            )}
            Xác nhận chuyển
          </button>
        </div>
      </div>
    </Modal>
  )
}