"use client"

import { BaseTextInput, BaseTextarea } from "@/components/common/form"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import Modal from "@/components/common/modal/Modal"
import { showToast } from "@/components/common/ToastMessage"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import { createTelesalesTask } from "@/features/telesales/services/telesales-task.service"
import { useEffect, useMemo, useState, type FormEvent } from "react"
import { LuLoader, LuSearch } from "react-icons/lu"
import { TelesalesTaskSourceType } from "@/lib/shared/enums/telesales.enums"
import { getPhoneValidationError } from "@/lib/server/phoneValidation"
import { useUserChannelsAndFlowDataQuery } from "@/features/telesales/queries"
import { useTelesalesModals } from "../../telesale/contexts/TelesalesModalsContext"
import ModalCustomer from "../../telesale/components/ModalCustomer"
import type { TelesalesTask } from "@/features/telesales/types"

interface ModalTaskMarketingProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

interface ChannelOption {
  channelId: string
  providerId: string
  providerName: string
  flowId?: string
  flowName?: string
}

interface FlowDataOption {
  id: string
  name?: string | null
  type: string
  flowId?: string
  flowName?: string
}

export default function ModalTaskMarketing({
  isOpen,
  onClose,
  onSuccess,
}: ModalTaskMarketingProps) {
  const { currentUser } = useAuthStore()
  const currentUserId = currentUser?.id

  const { openCustomerLookup, customerLookupTask, closeCustomerLookup } = useTelesalesModals()

  const [customerName, setCustomerName] = useState("")
  const [phone, setPhone] = useState("")
  const [note, setNote] = useState("")
  const [selectedSourceType, setSelectedSourceType] = useState<TelesalesTaskSourceType | null>(null)
  const [selectedChannel, setSelectedChannel] = useState<ChannelOption | null>(null)
  const [selectedFlowData, setSelectedFlowData] = useState<FlowDataOption | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Query channels và flow_data của user hiện tại
  const { data: channelsAndFlowData, isLoading: isLoadingChannelsAndFlowData } =
    useUserChannelsAndFlowDataQuery()

  // Danh sách source type options
  const sourceTypeOptions = useMemo(
    () => [
      { value: TelesalesTaskSourceType.FACEBOOK_PAGE, label: "Facebook Page" },
      { value: TelesalesTaskSourceType.HOTLINE, label: "Hotline" },
      { value: TelesalesTaskSourceType.LADI_PAGE, label: "Ladi Page" },
    ],
    [],
  )

  // Lấy danh sách channels từ API
  const availableChannels = useMemo<ChannelOption[]>(() => {
    if (!channelsAndFlowData?.channels) return []
    return channelsAndFlowData.channels.map((ch) => ({
      channelId: ch.channelId,
      providerId: ch.providerId,
      providerName: ch.providerName,
      flowId: ch.flowId,
      flowName: ch.flowName,
    }))
  }, [channelsAndFlowData?.channels])

  // Lấy danh sách flow_data từ API
  const availableFlowData = useMemo<FlowDataOption[]>(() => {
    if (!channelsAndFlowData?.flowData) return []
    return channelsAndFlowData.flowData.map((fd) => ({
      id: fd.id,
      name: fd.name || null,
      type: fd.type,
      flowId: fd.flowId,
      flowName: fd.flowName,
    }))
  }, [channelsAndFlowData?.flowData])

  // Filter flow_data theo sourceType
  const filteredFlowData = useMemo<FlowDataOption[]>(() => {
    if (!selectedSourceType) return []
    return availableFlowData.filter((fd) => {
      if (selectedSourceType === TelesalesTaskSourceType.HOTLINE) {
        return fd.type === "hotline"
      } else if (selectedSourceType === TelesalesTaskSourceType.LADI_PAGE) {
        return fd.type === "ladi_page"
      }
      return false
    })
  }, [selectedSourceType, availableFlowData])

  // Reset khi đóng modal
  useEffect(() => {
    if (isOpen) {
      setCustomerName("")
      setPhone("")
      setNote("")
      setSelectedSourceType(null)
      setSelectedChannel(null)
      setSelectedFlowData(null)
    }
  }, [isOpen])

  // Reset channel và flowData khi sourceType thay đổi
  useEffect(() => {
    setSelectedChannel(null)
    setSelectedFlowData(null)
  }, [selectedSourceType])

  // Handle open customer lookup - tạo task tạm thời từ phone và customerName
  const handleOpenCustomerLookup = () => {
    if (!phone.trim()) {
      showToast({
        type: "ERROR",
        status: "failed",
        title: "Vui lòng nhập số điện thoại để tra cứu",
      })
      return
    }

    const cleanedPhone = phone.replace(/\s+/g, '')

    // Tạo task tạm thời để lookup customer
    const tempTask: TelesalesTask = {
      id: `temp-${Date.now()}`,
      phone: cleanedPhone,
      customerName: customerName.trim() || undefined,
      customerId: undefined,
      customer: undefined,
      phones: cleanedPhone ? [
        {
          international: cleanedPhone,
          national: cleanedPhone,
          raw: cleanedPhone,
        }
      ] : [],
      assignedUserId: currentUserId || '',
      assignedUser: undefined,
      assignedByUserId: undefined,
      assignedByUser: undefined,
      groupUserId: undefined,
      group: undefined,
      flowId: undefined,
      flow: undefined,
      adsUserId: undefined,
      adsUser: undefined,
      statusId: undefined,
      status: undefined,
      previousStatusId: undefined,
      previousStatus: undefined,
      actionId: undefined,
      action: undefined,
      isPendingInteraction: false,
      isComplete: false,
      isEditable: false,
      isOldCustomer: false,
      sourceType: selectedSourceType || undefined,
      metadata: {},
      notes: undefined,
      updatedBy: undefined,
      updatedByUser: undefined,
      schedulerMetadata: undefined,
      orderId: undefined,
      order: undefined,
      orderCreatedAt: undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as TelesalesTask

    openCustomerLookup(tempTask)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    // Validate phone number
    const phoneError = getPhoneValidationError(phone)
    if (phoneError) {
      showToast({
        type: "ERROR",
        status: "failed",
        title: phoneError,
      })
      return
    }

    if (!selectedSourceType) {
      showToast({
        type: "ERROR",
        status: "failed",
        title: "Vui lòng chọn loại nguồn dữ liệu",
      })
      return
    }

    if (selectedSourceType === TelesalesTaskSourceType.FACEBOOK_PAGE && !selectedChannel) {
      showToast({
        type: "ERROR",
        status: "failed",
        title: "Vui lòng chọn channel",
      })
      return
    }

    if (
      (selectedSourceType === TelesalesTaskSourceType.HOTLINE ||
        selectedSourceType === TelesalesTaskSourceType.LADI_PAGE) &&
      !selectedFlowData
    ) {
      showToast({
        type: "ERROR",
        status: "failed",
        title: "Vui lòng chọn nguồn dữ liệu",
      })
      return
    }

    setSubmitting(true)
    try {
      const payload: any = {
        phone: phone.replace(/\s+/g, ''),
        customerName: customerName.trim() || undefined,
        assignedByUserId: currentUserId,
        sourceType: selectedSourceType,
        note: note.trim() || undefined,
      }

      if (selectedSourceType === TelesalesTaskSourceType.FACEBOOK_PAGE && selectedChannel) {
        payload.channelId = selectedChannel.channelId
        payload.providerId = selectedChannel.providerId
        payload.providerName = selectedChannel.providerName
      } else if (selectedFlowData) {
        payload.sourceId = selectedFlowData.id
        payload.providerId = selectedFlowData.id
        payload.providerName = selectedFlowData.name || undefined
      }

      await createTelesalesTask(payload)

      showToast({
        type: "SUCCESS",
        status: "success",
        title: "Đã tạo task thành công",
      })

      // Reset form
      setCustomerName("")
      setPhone("")
      setNote("")
      setSelectedSourceType(null)
      setSelectedChannel(null)
      setSelectedFlowData(null)

      onSuccess?.()
      onClose()
    } catch (error: any) {
      showToast({
        type: "ERROR",
        status: "failed",
        title: "Không thể tạo task",
        content: error?.message || "Vui lòng thử lại sau",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleClose = () => {
    if (!submitting) {
      setCustomerName("")
      setPhone("")
      setNote("")
      setSelectedSourceType(null)
      setSelectedChannel(null)
      setSelectedFlowData(null)
      onClose()
    }
  }

  const isLoading = isLoadingChannelsAndFlowData

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Tạo tác nghiệp mới">
      <form onSubmit={handleSubmit} className="w-[50vw]">
        <div className="h-[60vh] border-b border-line p-4 space-y-4 overflow-y-auto custom-scrollbar">
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <LuLoader size={24} className="animate-spin text-primary" />
              <span className="ml-3 text-sm text-slate-600">Đang tải dữ liệu...</span>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <BaseTextInput
                    label="Tên khách hàng"
                    value={customerName}
                    onChange={(v) => setCustomerName(v)}
                    placeholder="Nhập tên khách hàng"
                  />
                </div>

                <div>
                  <BaseTextInput
                    label="Số điện thoại"
                    value={phone}
                    onChange={(v) => setPhone(v)}
                    placeholder="Nhập số điện thoại"
                    right={
                      phone.trim() ? (
                        <button
                          type="button"
                          onClick={handleOpenCustomerLookup}
                          className="outline-none text-gray-400 hover:text-primary transition-colors p-0.5"
                          title="Tra cứu khách hàng"
                        >
                          <LuSearch size={16} />
                        </button>
                      ) : undefined
                    }
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Loại nguồn dữ liệu <span className="text-red-500">*</span>
                  </label>
                  <DefaultSelectDropdown
                    options={sourceTypeOptions}
                    value={selectedSourceType}
                    onChange={(opt) => setSelectedSourceType(opt ? opt.value : null)}
                    getLabel={(opt) => opt.label}
                    getValue={(opt) => opt.value}
                    placeholder="Chọn loại nguồn dữ liệu"
                    disabled={submitting}
                    buttonClassName="w-full"
                    contentMaxHeight="200px"
                  />
                </div>
              </div>

              {selectedSourceType === TelesalesTaskSourceType.FACEBOOK_PAGE && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Trang <span className="text-red-500">*</span>
                  </label>
                  <DefaultSelectDropdown
                    options={availableChannels}
                    value={selectedChannel?.channelId}
                    onChange={(opt) => setSelectedChannel(opt || null)}
                    getLabel={(opt) => {
                      const flowInfo = opt.flowName ? ` (${opt.flowName})` : ""
                      return `${opt.providerName || "Không có tên"}${flowInfo}`
                    }}
                    getValue={(opt) => opt.channelId}
                    placeholder={
                      isLoadingChannelsAndFlowData
                        ? "Đang tải..."
                        : availableChannels.length === 0
                          ? "Không có Trang"
                          : "Chọn Trang"
                    }
                    disabled={
                      submitting || isLoadingChannelsAndFlowData || availableChannels.length === 0
                    }
                    buttonClassName="w-full"
                    contentMaxHeight="200px"
                  />
                </div>
              )}

              {(selectedSourceType === TelesalesTaskSourceType.HOTLINE ||
                selectedSourceType === TelesalesTaskSourceType.LADI_PAGE) && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nguồn dữ liệu <span className="text-red-500">*</span>
                  </label>
                  <DefaultSelectDropdown
                    options={filteredFlowData}
                    value={selectedFlowData?.id}
                    onChange={(opt) => setSelectedFlowData(opt || null)}
                    getLabel={(opt) => {
                      const flowInfo = opt.flowName ? ` (${opt.flowName})` : ""
                      return `${opt.name || "Không có tên"}${flowInfo}`
                    }}
                    getValue={(opt) => opt.id}
                    placeholder={
                      isLoadingChannelsAndFlowData
                        ? "Đang tải..."
                        : filteredFlowData.length === 0
                          ? "Không có dữ liệu"
                          : selectedSourceType === TelesalesTaskSourceType.HOTLINE
                            ? "Chọn hotline"
                            : "Chọn ladi page"
                    }
                    disabled={
                      submitting || isLoadingChannelsAndFlowData || filteredFlowData.length === 0
                    }
                    buttonClassName="w-full"
                    contentMaxHeight="200px"
                  />
                </div>
              )}

              <div>
                <BaseTextarea
                  label="Ghi chú"
                  value={note}
                  onChange={(v) => setNote(v)}
                  placeholder="Nhập ghi chú (tùy chọn)"
                  rows={3}
                  disabled={submitting}
                />
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 p-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={submitting || isLoading}
            className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-md hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {submitting && <LuLoader size={16} className="animate-spin" />}
            Tạo tác nghiệp
          </button>
        </div>
      </form>
      <ModalCustomer task={customerLookupTask} isOpen={!!customerLookupTask} onClose={closeCustomerLookup} />
    </Modal>
  )
}
