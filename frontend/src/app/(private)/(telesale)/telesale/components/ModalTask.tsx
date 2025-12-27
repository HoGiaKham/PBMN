"use client"

import { BaseTextInput, BaseTextarea } from "@/components/common/form"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import Modal from "@/components/common/modal/Modal"
import { showToast } from "@/components/common/ToastMessage"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import {
  createTelesalesTask,
  getFlowDataSource,
} from "@/features/telesales/services/telesales-task.service"
import { getChannelsLookup } from "@/features/telesales/services/telesales-flow-assignment.service"
import { useEffect, useMemo, useState, type FormEvent } from "react"
import { LuLoader } from "react-icons/lu"
import { useTelesalesUserSettings } from "../contexts/TelesalesUserSettingsContext"
import type {
  FlowWithGroups,
  GroupWithUsers,
  UserInGroup,
} from "@/features/telesales/types/telesales-user-settings.type"
import { useQuery } from "@tanstack/react-query"
import { queryClientParams } from "@/lib/server"
import { TelesalesTaskSourceType } from "@/lib/shared/enums/telesales.enums"
import { getPhoneValidationError } from "@/lib/shared/utils/phone-validation"

interface ModalTaskProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

interface ChannelOption {
  id: string
  channelId: string
  providerId: string
  providerName: string
  flowId: string
  flowName: string
}

interface SourceOption {
  id: string
  name: string | null
  type: string
  userId?: string
  flowId: string
  flowName: string
}

export default function ModalTask({ isOpen, onClose, onSuccess }: ModalTaskProps) {
  const { userSettings } = useTelesalesUserSettings()
  const { currentUser } = useAuthStore()
  const currentUserId = currentUser?.id

  const [customerName, setCustomerName] = useState("")
  const [phone, setPhone] = useState("")
  const [note, setNote] = useState("")
  const [selectedSourceType, setSelectedSourceType] = useState<TelesalesTaskSourceType | null>(null)
  const [selectedSource, setSelectedSource] = useState<
    | {
        type: TelesalesTaskSourceType
        channelId?: string
        sourceId?: string
        providerId?: string
        providerName?: string
        adsUserId?: string
        flowId: string
        flowName: string
      }
    | null
  >(null)
  const [selectedFlow, setSelectedFlow] = useState<FlowWithGroups | null>(null)
  const [selectedGroup, setSelectedGroup] = useState<GroupWithUsers | null>(null)
  const [selectedUser, setSelectedUser] = useState<UserInGroup | null>(null)
  const [assignmentType, setAssignmentType] = useState<"manual" | "auto">("auto")
  const [submitting, setSubmitting] = useState(false)

  // Query tất cả channels với flow info
  const { data: channelsLookup, isLoading: isLoadingChannels } = useQuery({
    queryKey: ["channels-lookup"],
    queryFn: () => getChannelsLookup(),
    ...queryClientParams,
    enabled: isOpen,
  })

  // Query tất cả flows để lấy sources
  const availableFlows = useMemo(() => {
    if (!userSettings?.flows) return []
    return userSettings.flows
  }, [userSettings?.flows])

  // Query sources từ tất cả flows
  const { data: allFlowDataSources, isLoading: isLoadingSources } = useQuery({
    queryKey: ["all-flow-data-sources", availableFlows.map((f) => f.flowId).join(",")],
    queryFn: async () => {
      const results = await Promise.all(
        availableFlows.map(async (flow) => {
          try {
            const data = await getFlowDataSource(flow.flowId)
            return { flowId: flow.flowId, flowName: flow.flowName, ...data }
          } catch {
            return { flowId: flow.flowId, flowName: flow.flowName, channels: [], sources: [] }
          }
        }),
      )
      return results
    },
    enabled: isOpen && availableFlows.length > 0,
    ...queryClientParams,
  })

  // Danh sách source type options
  const sourceTypeOptions = useMemo(
    () => [
      { value: TelesalesTaskSourceType.FACEBOOK_PAGE, label: "Facebook Page" },
      { value: TelesalesTaskSourceType.HOTLINE, label: "Hotline" },
      { value: TelesalesTaskSourceType.LADI_PAGE, label: "Ladi Page" },
    ],
    [],
  )

  // Lấy danh sách channels với flow info
  const availableChannels = useMemo<ChannelOption[]>(() => {
    if (!channelsLookup) return []
    return channelsLookup
      .filter((ch) => ch.flowId && ch.isAvailable)
      .map((ch) => ({
        id: ch.id,
        channelId: ch.id,
        providerId: ch.providerId,
        providerName: ch.providerName,
        flowId: ch.flowId!,
        flowName: ch.flowName || "",
      }))
  }, [channelsLookup])

  // Lấy danh sách sources với flow info
  const availableSources = useMemo<SourceOption[]>(() => {
    if (!allFlowDataSources) return []
    const sources: SourceOption[] = []
    allFlowDataSources.forEach((flowData) => {
      flowData.sources.forEach((source) => {
        sources.push({
          id: source.id,
          name: source.name,
          type: source.type,
          userId: source.userId,
          flowId: flowData.flowId,
          flowName: flowData.flowName,
        })
      })
    })
    return sources
  }, [allFlowDataSources])

  // Filter channels/sources theo sourceType
  const filteredOptions = useMemo<
    Array<{
      type: TelesalesTaskSourceType
      channelId?: string
      sourceId?: string
      providerId: string
      providerName?: string
      adsUserId?: string
      flowId: string
      flowName: string
    }>
  >(() => {
    if (!selectedSourceType) return []

    if (selectedSourceType === TelesalesTaskSourceType.FACEBOOK_PAGE) {
      return availableChannels.map((ch) => ({
        type: TelesalesTaskSourceType.FACEBOOK_PAGE,
        channelId: ch.channelId,
        providerId: ch.providerId,
        providerName: ch.providerName,
        adsUserId: undefined,
        flowId: ch.flowId,
        flowName: ch.flowName,
      }))
    } else {
      return availableSources
        .filter((s) => s.type === selectedSourceType)
        .map((s) => ({
          type: selectedSourceType,
          sourceId: s.id,
          providerId: s.id,
          providerName: s.name || undefined,
          adsUserId: s.userId,
          flowId: s.flowId,
          flowName: s.flowName,
        }))
    }
  }, [selectedSourceType, availableChannels, availableSources])

  // Lấy danh sách groups từ flow đã chọn
  const availableGroups = useMemo(() => {
    if (!selectedFlow) return []
    return selectedFlow.groups
  }, [selectedFlow])

  // Lấy danh sách users từ group đã chọn
  const assignableUsers = useMemo(() => {
    if (!selectedGroup) return []
    return selectedGroup.users
  }, [selectedGroup])

  // Reset khi đóng modal
  useEffect(() => {
    if (isOpen) {
      setCustomerName("")
      setPhone("")
      setNote("")
      setSelectedSourceType(null)
      setSelectedSource(null)
      setSelectedFlow(null)
      setSelectedGroup(null)
      setSelectedUser(null)
      setAssignmentType("auto")
    }
  }, [isOpen])

  // Reset source và flow khi sourceType thay đổi
  useEffect(() => {
    setSelectedSource(null)
    setSelectedFlow(null)
    setSelectedGroup(null)
    setSelectedUser(null)
  }, [selectedSourceType])

  // Set flow khi source được chọn
  useEffect(() => {
    if (selectedSource) {
      const flow = availableFlows.find((f) => f.flowId === selectedSource.flowId)
      setSelectedFlow(flow || null)
    } else {
      setSelectedFlow(null)
    }
  }, [selectedSource, availableFlows])

  // Reset group và user khi flow thay đổi
  useEffect(() => {
    if (selectedFlow) {
      setSelectedGroup(null)
      setSelectedUser(null)
    }
  }, [selectedFlow])

  // Reset user khi group thay đổi
  useEffect(() => {
    if (selectedGroup) {
      setSelectedUser(null)
    }
  }, [selectedGroup])

  // Reset user khi chuyển sang auto assignment
  useEffect(() => {
    if (assignmentType === "auto") {
      setSelectedUser(null)
    }
  }, [assignmentType])

  // Set default user khi có group và assignmentType là manual
  useEffect(() => {
    if (
      assignmentType === "manual" &&
      selectedGroup &&
      assignableUsers.length > 0 &&
      !selectedUser
    ) {
      const currentUserOption = assignableUsers.find((u) => u.userId === currentUserId)
      setSelectedUser(currentUserOption || assignableUsers[0] || null)
    }
  }, [assignmentType, selectedGroup, assignableUsers, currentUserId, selectedUser])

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

    if (!selectedSource) {
      showToast({
        type: "ERROR",
        status: "failed",
        title: "Vui lòng chọn nguồn dữ liệu",
      })
      return
    }

    if (!selectedFlow) {
      showToast({
        type: "ERROR",
        status: "failed",
        title: "Không tìm thấy flow tương ứng",
      })
      return
    }

    if (assignmentType === "manual" && !selectedGroup) {
      showToast({
        type: "ERROR",
        status: "failed",
        title: "Vui lòng chọn nhóm",
      })
      return
    }

    if (assignmentType === "manual" && !selectedUser) {
      showToast({
        type: "ERROR",
        status: "failed",
        title: "Vui lòng chọn người đảm nhận",
      })
      return
    }

    setSubmitting(true)
    try {
      await createTelesalesTask({
        phone: phone.trim(),
        customerName: customerName.trim() || undefined,
        assignedUserId: assignmentType === "manual" && selectedUser ? selectedUser.userId : undefined,
        assignedByUserId: currentUserId,
        groupUserId: assignmentType === "manual" && selectedGroup ? selectedGroup.groupId : undefined,
        sourceType: selectedSourceType,
        note: note.trim() || undefined,
        channelId: selectedSource.channelId,
        sourceId: selectedSource.sourceId,
        providerId: selectedSource.providerId,
        providerName: selectedSource.providerName,
        adsUserId: selectedSource.adsUserId,
      })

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
      setSelectedSource(null)
      setSelectedFlow(null)
      setSelectedGroup(null)
      setSelectedUser(null)
      setAssignmentType("auto")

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
      setSelectedSource(null)
      setSelectedFlow(null)
      setSelectedGroup(null)
      setSelectedUser(null)
      setAssignmentType("auto")
      onClose()
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Tạo tác nghiệp mới">
      <form onSubmit={handleSubmit} className="w-[50vw]">
        <div className="h-[60vh] border-b border-line p-4 space-y-4 overflow-y-auto custom-scrollbar">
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

          {selectedSourceType && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nguồn dữ liệu <span className="text-red-500">*</span>
              </label>
              <DefaultSelectDropdown
                options={filteredOptions}
                value={
                  selectedSource?.channelId ||
                  selectedSource?.sourceId ||
                  undefined
                }
                onChange={(opt) => setSelectedSource(opt || null)}
                getLabel={(opt) => {
                  if (selectedSourceType === TelesalesTaskSourceType.FACEBOOK_PAGE) {
                    return `${opt.providerName || "Không có tên"} (${opt.flowName})`
                  } else {
                    return `${opt.providerName || "Không có tên"} (${opt.flowName})`
                  }
                }}
                getValue={(opt) => (opt.channelId || opt.sourceId) || ""}
                placeholder={
                  selectedSourceType === TelesalesTaskSourceType.FACEBOOK_PAGE
                    ? isLoadingChannels
                      ? "Đang tải..."
                      : filteredOptions.length === 0
                        ? "Không có dữ liệu"
                        : "Chọn channel"
                    : isLoadingSources
                      ? "Đang tải..."
                      : filteredOptions.length === 0
                        ? "Không có dữ liệu"
                        : selectedSourceType === TelesalesTaskSourceType.HOTLINE
                          ? "Chọn hotline"
                          : "Chọn ladi page"
                }
                disabled={
                  submitting ||
                  (selectedSourceType === TelesalesTaskSourceType.FACEBOOK_PAGE
                    ? isLoadingChannels
                    : isLoadingSources) ||
                  filteredOptions.length === 0
                }
                buttonClassName="w-full"
                contentMaxHeight="200px"
              />
            </div>
          )}

          {selectedFlow && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nguồn (Flow) <span className="text-red-500">*</span>
              </label>
              <DefaultSelectDropdown
                options={[selectedFlow]}
                value={selectedFlow.flowId}
                onChange={() => {}} // Read-only
                getLabel={(opt) => opt.flowName}
                getValue={(opt) => opt.flowId}
                placeholder="Flow"
                disabled={true}
                buttonClassName="w-full"
                contentMaxHeight="200px"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nhóm{" "}
                {assignmentType === "manual" && <span className="text-red-500">*</span>}
              </label>
              <DefaultSelectDropdown
                options={availableGroups}
                value={selectedGroup?.groupId}
                onChange={(opt) => setSelectedGroup(opt || null)}
                getLabel={(opt) => opt.groupName}
                getValue={(opt) => opt.groupId}
                placeholder="Chọn nhóm"
                disabled={submitting || !selectedFlow}
                buttonClassName="w-full"
                contentMaxHeight="200px"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Người đảm nhận{" "}
                {assignmentType === "manual" && <span className="text-red-500">*</span>}
              </label>
              <DefaultSelectDropdown
                options={assignableUsers}
                value={selectedUser?.userId}
                onChange={(opt) => setSelectedUser(opt || null)}
                getLabel={(opt) => opt.fullName || opt.username || "Không có tên"}
                getValue={(opt) => opt.userId}
                placeholder="Chọn người đảm nhận"
                disabled={submitting || !selectedGroup || assignmentType === "auto"}
                buttonClassName="w-full"
                contentMaxHeight="200px"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Phân công <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="assignmentType"
                  value="manual"
                  checked={assignmentType === "manual"}
                  onChange={(e) => setAssignmentType(e.target.value as "manual" | "auto")}
                  disabled={submitting}
                  className="w-4 h-4 text-primary focus:ring-primary"
                />
                <span className="text-sm text-gray-700">Chỉ định nhân viên</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="assignmentType"
                  value="auto"
                  checked={assignmentType === "auto"}
                  onChange={(e) => setAssignmentType(e.target.value as "manual" | "auto")}
                  disabled={submitting}
                  className="w-4 h-4 text-primary focus:ring-primary"
                />
                <span className="text-sm text-gray-700">Hệ thống tự phân công</span>
              </label>
            </div>
          </div>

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
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-md hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {submitting && <LuLoader size={16} className="animate-spin" />}
            Tạo tác nghiệp
          </button>
        </div>
      </form>
    </Modal>
  )
}
