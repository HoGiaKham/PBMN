"use client"

import { useEffect, useState, useMemo } from "react"
import { LuRefreshCw, LuSend } from "react-icons/lu"
import SearchInput from "@/components/common/form/SearchInput"
import TableLoadingOverlay from "@/components/common/overlay/TableLoadingOverlay"
import { useDelayedLoading } from "@/hooks/useDelayedLoading"
import { showToast } from "@/components/common/ToastMessage"
import ChangeOwnerModal from "./ChangeOwnerModal"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import {
  getLeadFlowUserMatrix,
  updateChannelFlowAssignment,
} from "@/features/telesales/services"

import type { ManagedChannelDto } from "@/features/telesales/types"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { isSearchMatch } from "@/lib/shared/utils/search-match.ts"
import { getMyManagedChannels } from "@/features/channel/services/channel-service"

export default function FacebookPageTab() {
  const [channels, setChannels] = useState<ManagedChannelDto[]>([])
  const [myFlows, setMyFlows] = useState<{ id: string; name: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [flowLoading, setFlowLoading] = useState(true)
  const [updatingChannelId, setUpdatingChannelId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedChannel, setSelectedChannel] = useState<ManagedChannelDto | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const visibleLoading = useDelayedLoading(loading, 800)
  const currentUserId = useAuthStore((s) => s.currentUser?.id)

  const fetchData = async () => {
    try {
      setLoading(true)
      setFlowLoading(true)

      const [channelResult, matrixResult] = await Promise.all([
        getMyManagedChannels(),
        getLeadFlowUserMatrix(),
      ])

      setChannels(channelResult)

      const flowMap = new Map<string, string>()
      matrixResult.forEach((group) => {
        group.flows.forEach((flow) => {
          if (flow.activeUserCount > 0) flowMap.set(flow.flowId, flow.flowName)
        })
      })
      setMyFlows(Array.from(flowMap, ([id, name]) => ({ id, name })))
    } catch (err) {
      console.error("Lỗi tải dữ liệu:", err)
      showToast({ status: "failed", title: "Lỗi", content: "Không thể tải dữ liệu" })
    } finally {
      setLoading(false)
      setFlowLoading(false)
    }
  }

  const onOpenModal = (channel: ManagedChannelDto) => {
    setSelectedChannel(channel)
    setIsModalOpen(true)
}
  const onCloseModal = () => {
      setIsModalOpen(false)
  }
  useEffect(() => {
    fetchData()
  }, [])

const filteredChannels = useMemo(() => {
    return channels.filter((c) => 
      isSearchMatch(c, searchQuery, [
        (item) => item.providerName,
        (item) => item.providerId,
        (item) => item.flowId ? "hoat dong" : "tam dung"
      ])
    )
  }, [channels, searchQuery])

  const handleRefresh = () => fetchData()

  const handleFlowChange = async (channel: ManagedChannelDto, newFlowId: string) => {
    const finalFlowId = newFlowId === "" ? null : newFlowId;

    if (finalFlowId === channel.flowId) return

    try {
      setUpdatingChannelId(channel.id)
      await updateChannelFlowAssignment(channel.id, finalFlowId as any)
      
      setChannels((prev) =>
        prev.map((c) => {
            if (c.id !== channel.id) return c;
            return { ...c, flowId: finalFlowId, isActive: !!finalFlowId }
        })
      )
      
      const msg = finalFlowId ? "Đã chuyển kênh sang luồng mới!" : "Đã ngắt kết nối (Tạm dừng) trang!";
      showToast({ status: "success", title: "Thành công", content: msg })
    } catch (err: any) {
      showToast({ status: "failed", title: "Lỗi", content: err?.message || "Không thể chuyển luồng" })
      fetchData()
    } finally {
      setUpdatingChannelId(null)
    }
  }

  return (
    <div className="p-3 space-y-3">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-sm font-bold text-slate-800">Quản lý trang Facebook</h1>
          <p className="text-xs text-slate-500 mt-1">Quản lý các trang Facebook mà bạn đang là Ad Owner</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 text-[0.8rem] font-semibold 
          text-gray-700 bg-white border border-gray-300 rounded-df shadow-sm hover:bg-gray-50 
          hover:shadow-md transition-all disabled:opacity-50"
        >
          <LuRefreshCw size={14} className={loading ? "animate-spin" : ""} />
          <span>Làm mới</span>
        </button>
      </div>

      <div className="bg-white rounded-md border border-line p-3 relative min-h-[200px]">
        <TableLoadingOverlay show={visibleLoading} />

        <div className="mb-3">
          <SearchInput 
            placeholder="Tìm kiếm trang (Tên, ID)..." 
            onChange={(val) => setSearchQuery(val)}
          />
        </div>

        <div className="space-y-3">
          <div className="font-medium text-xs text-slate-500 uppercase tracking-wider mb-2">
            Danh sách trang ({filteredChannels.length})
          </div>

          {filteredChannels.length === 0 && !loading && (
            <div className="text-center py-10 text-slate-400 text-sm">
               {searchQuery ? "Không tìm thấy trang nào phù hợp." : "Bạn chưa quản lý trang Facebook nào."}
            </div>
          )}

          {filteredChannels.map((channel) => {
            const isOwner = currentUserId === channel.ownerUserId
            const hasFlow = !!channel.flowId

            return (
              <div
                key={channel.id}
                className="border rounded-md p-3 hover:shadow-sm transition-all bg-white flex flex-col gap-3"
              >
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-800">{channel.providerName}</span>
                    <span className="text-xs text-slate-500">- {channel.providerId}</span>
                  </div>
                  
                  {/* Thay thế Badge Facebook bằng Badge Trạng thái */}
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border uppercase ${
                    hasFlow 
                      ? "text-green-600 bg-green-50 border-green-100" 
                      : "text-slate-500 bg-slate-100 border-slate-200"
                  }`}>
                    {hasFlow ? "ĐANG HOẠT ĐỘNG" : "TẠM DỪNG"}
                  </span>
                </div>

                <div className="w-full max-w-sm">
                  <DefaultSelectDropdown
                      options={myFlows}
                      value={channel.flowId}
                      allowClear
                      clearLabel="-- Ngắt kết nối (Tạm dừng) --"
                      disabled={!isOwner || updatingChannelId === channel.id || flowLoading}
                      placeholder="-- Chọn luồng --"
                      getLabel={(flow) => flow.name}
                      getValue={(flow) => flow.id}
                    onChange={(flow) => {
                      const newFlowId = flow ? flow.id : null
                      handleFlowChange(channel, newFlowId as any)
                    }}
                    className="w-full"
                    contentMaxHeight="240px"
                    usePortal={true}
                    buttonClassName={!channel.flowId ? "text-slate-500 italic" : "text-slate-800 font-medium"}
                  />

                  
                  {updatingChannelId === channel.id && (
                    <p className="text-xs text-primary animate-pulse mt-1">Đang cập nhật...</p>
                  )}
                  {!isOwner && (
                    <p className="text-[10px] text-slate-400 mt-1 italic">* Chỉ Ad Owner mới được thay đổi</p>
                  )}
                </div>

                <div className="flex items-center justify-end mt-1 pt-2 border-t border-slate-50">
                  {isOwner && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onOpenModal(channel)
                      }}
                      title="Chuyển quyền sở hữu"
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-blue-600 
                      hover:bg-blue-50 rounded-md border border-transparent hover:border-blue-100 transition-all"
                    >
                      <LuSend size={14} />
                      <span>Chuyển quyền</span>
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {selectedChannel && (
          <ChangeOwnerModal
              channel={selectedChannel}
              open={isModalOpen} 
              onOpenChange={(open) => !open && onCloseModal()} 
              onSuccess={handleRefresh}
          />
      )}

    </div>
  )
}