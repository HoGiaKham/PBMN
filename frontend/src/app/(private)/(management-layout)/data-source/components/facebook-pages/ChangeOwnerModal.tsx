"use client"

import { useEffect, useState } from "react"
import Image from "next/image" // Thêm Image
import { showToast } from "@/components/common/ToastMessage"
import Modal from "@/components/common/modal/Modal"
import { getChannelConnectedUsers, transferChannelOwner } from "@/features/telesales/services/telesales-flow-assignment.service"
import type { ManagedChannelDto } from "@/features/telesales/types" // Sửa lại import cho chuẩn nếu cần
import { LuUserCheck, LuUser, LuCheck } from "react-icons/lu" // Icon chuẩn
import { getFacebookPictureUrl } from "@/lib/server/getFacebookPublic" // Helper lấy ảnh FB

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
  const [users, setUsers] = useState<UserOption[]>([])
  const [selectedUserId, setSelectedUserId] = useState("")
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (open && channel.id) loadChannelUsers(channel.id)
  }, [open, channel])

  const loadChannelUsers = async (channelId: string) => {
    try {
      setLoading(true)
      const result = await getChannelConnectedUsers(channelId)
      const mapped: UserOption[] = result.map((u: any) => ({
        id: u.userId,
        name: u.fullName || u.username,
        username: u.username,
        isOwner: u.isOwner,
      }))
      setUsers(mapped)
      const currentOwner = mapped.find(u => u.isOwner)
      if (currentOwner) setSelectedUserId(currentOwner.id)
    } catch (err) {
      console.error(err)
      showToast({ status: "failed", title: "Lỗi", content: "Không thể tải danh sách nhân viên" })
    } finally {
      setLoading(false)
    }
  }

  const handleTransfer = async () => {
    if (!selectedUserId) return
    try {
      setSubmitting(true)
      await transferChannelOwner(channel.id, selectedUserId)
      showToast({ status: "success", title: "Thành công", content: "Đã cập nhật quyền Ad Owner!" })
      onSuccess()
      onOpenChange(false)
    } catch (err: any) {
      showToast({ status: "failed", title: "Lỗi", content: err?.message || "Chuyển quyền thất bại" })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal title="Chuyển quyền Ad Owner" isOpen={open} onClose={() => onOpenChange(false)}>
      <div className="p-5 w-[500px] max-w-full bg-white text-slate-800">
        
        {/* 1. Header Info Channel (Giống modal kia) */}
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
            <h4 className="font-bold text-base text-slate-900 truncate" title={channel.providerName}>
                {channel.providerName}
            </h4>
            <div className="flex items-center gap-2 mt-1">
                 <span className="text-[11px] text-slate-500 font-mono border border-slate-200 bg-white px-1 rounded">
                    ID: {channel.providerId}
                 </span>
            </div>
          </div>
        </div>

        {/* 2. List Users (Style chuẩn đẹp) */}
        <div className="mb-4">
          <div className="text-xs font-bold text-slate-600 uppercase tracking-wide mb-2">
             Chọn nhân viên thay thế ({users.length})
          </div>
          
          <div className="border border-slate-200 rounded-lg overflow-hidden h-[250px] bg-white relative flex flex-col">
            {loading ? (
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
                    <label
                      key={user.id}
                      className={`
                        flex items-center justify-between p-2.5 rounded cursor-pointer transition-all border border-transparent
                        ${isSelected 
                            ? "bg-blue-50 border-blue-100" 
                            : "hover:bg-slate-50 border-transparent"}
                      `}
                    >
                      <div className="flex items-center gap-3 overflow-hidden">
                        {/* Radio custom */}
                        <div className={`
                            w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-all
                            ${isSelected ? "border-blue-600 bg-blue-600" : "border-slate-300 bg-white"}
                        `}>
                            {isSelected && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                            <input
                              type="radio"
                              name="newOwner"
                              value={user.id}
                              checked={isSelected}
                              onChange={() => setSelectedUserId(user.id)}
                              className="hidden" 
                            />
                        </div>
                        
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-700 flex items-center gap-2 truncate">
                            {user.name}
                            {user.isOwner && (
                              <span className="shrink-0 text-[10px] bg-orange-50 text-orange-600 px-1.5 py-0.5 rounded font-bold border border-orange-100 flex items-center gap-1">
                                <LuUserCheck size={10}/> Hiện tại
                              </span>
                            )}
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

        {/* 3. Footer Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
          <button 
            onClick={() => onOpenChange(false)}
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-md transition-colors bg-white border border-transparent hover:border-slate-200"
          >
            Hủy bỏ
          </button>
          <button
            onClick={handleTransfer}
            disabled={!selectedUserId || submitting}
            className="px-5 py-2 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-md flex items-center gap-2 disabled:opacity-50 transition-all shadow-sm active:scale-95"
          >
            {submitting ? (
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