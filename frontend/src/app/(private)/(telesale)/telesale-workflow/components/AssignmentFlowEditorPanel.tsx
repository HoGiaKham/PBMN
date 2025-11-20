"use client"

import { useEffect, useMemo, useState } from "react"
import {
  createTelesalesFlowAssignment,
  updateTelesalesFlowAssignment,
  deleteTelesalesFlowAssignment,
} from "@/features/telesales/services/telesales-flow-assignment.service"
import { showToast } from "@/components/common/ToastMessage"
import {
  AssignmentFlowChannelOption,
  AssignmentFlowUserDto,
  FlowInitialStatusConfig,
  FlowInitialStatusItem,
} from "@/features/telesales/types"
import {
  useAssignableChannelsQuery,
  useResolveTelesalesFlowUsersQuery,
  useTelesalesFlowAssignmentQuery,
} from "@/hooks/queries/useTelesalesFlowAssignmentQuery"
import { getUserGroups } from "@/features/user-group/services/user-group-service"
import { PaginatedResult } from "@/lib/shared/types"
import { UserGroup, UserGroupType } from "@/features/user-group/types"
import { useQuery } from "@tanstack/react-query"
import { FiAlertTriangle, FiLoader, FiSearch } from "react-icons/fi"
import { LuTrash2 } from "react-icons/lu"
import Image from "next/image"
import { queryClientParams } from "@/lib/server"
import { getAllTelesalesTaskStatuses } from "@/features/telesales/services/telesales-task-status.service"
import { TELESALES_TASK_STATUS_KEY } from "@/lib/constants/query-key"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"

type AssignmentFlowEditorPanelProps = {
  action: "add" | "edit"
  flowId?: string
  onClose: () => void
  onSuccess: (newFlowId?: string) => void
}

type FormState = {
  name: string
  description?: string
  isActive: boolean
  channelIds: string[]
  groupIds: string[]
  assignedUserIds: string[]
  initialStatusConfig: FlowInitialStatusConfig
}

const initialState: FormState = {
  name: "",
  description: "",
  isActive: true,
  channelIds: [],
  groupIds: [],
  assignedUserIds: [],
  initialStatusConfig: {},
}

export default function AssignmentFlowEditorPanel({
  action,
  flowId,
  onClose,
  onSuccess,
}: AssignmentFlowEditorPanelProps) {
  const isEditMode = action === "edit" && !!flowId
  const [formState, setFormState] = useState<FormState>(initialState)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const { data: channelOptions, isLoading: loadingChannels } = useAssignableChannelsQuery()
  const {
    data: flowDetail,
    isFetching: loadingDetail,
  } = useTelesalesFlowAssignmentQuery(flowId)
  const groupQuery = useQuery<PaginatedResult<UserGroup>, Error>({
    queryKey: ["user-groups", "all"],
    queryFn: () => getUserGroups({ page: 1, limit: 200, isActive: true }),
    ...queryClientParams,
  })

  const groupOptions = useMemo(() => groupQuery.data?.data ?? [], [groupQuery.data?.data])
  const statusQuery = useQuery({
    queryKey: [TELESALES_TASK_STATUS_KEY, "flow-initial"],
    queryFn: () => getAllTelesalesTaskStatuses(true),
    ...queryClientParams,
  })
  const statusOptions = useMemo(() => statusQuery.data ?? [], [statusQuery.data])
  const [channelSearch, setChannelSearch] = useState("")
  const [groupSearch, setGroupSearch] = useState("")

  const availableChannelOptions = useMemo(() => {
    if (!channelOptions) return []
    return channelOptions.filter(
      (opt) => !opt.assignedFlowId || opt.assignedFlowId === flowId,
    )
  }, [channelOptions, flowId])

  const filteredChannelOptions = useMemo(() => {
    if (!channelSearch.trim()) return availableChannelOptions
    const searchLower = channelSearch.toLowerCase()
    return availableChannelOptions.filter(
      (opt) =>
        opt.providerName?.toLowerCase().includes(searchLower) ||
        opt.providerId?.toLowerCase().includes(searchLower),
    )
  }, [availableChannelOptions, channelSearch])

  const filteredGroupOptions = useMemo(() => {
    if (!groupSearch.trim()) return groupOptions
    const searchLower = groupSearch.toLowerCase()
    return groupOptions.filter(
      (group) =>
        group.name.toLowerCase().includes(searchLower) ||
        getGroupTypeLabel(group.type).toLowerCase().includes(searchLower),
    )
  }, [groupOptions, groupSearch])

  const { data: resolvedUsers, isFetching: resolvingUsers } = useResolveTelesalesFlowUsersQuery(
    formState.groupIds.length ? { groupIds: formState.groupIds } : undefined,
  )

  // Group users by groupId
  const usersByGroup = useMemo(() => {
    if (!resolvedUsers) return new Map<string, AssignmentFlowUserDto[]>()
    const map = new Map<string, AssignmentFlowUserDto[]>()
    resolvedUsers.forEach((user) => {
      user.groupIds.forEach((groupId) => {
        if (!map.has(groupId)) {
          map.set(groupId, [])
        }
        map.get(groupId)!.push(user)
      })
    })
    return map
  }, [resolvedUsers])

  const statusSelectOptions = useMemo(
    () =>
      statusOptions.map((status) => ({
        id: status.id,
        label: status.label,
      })),
    [statusOptions],
  )

  useEffect(() => {
    if (!isEditMode) {
      setFormState(initialState)
    }
  }, [isEditMode])

  useEffect(() => {
    if (!isEditMode || !flowDetail) return
    setFormState({
      name: flowDetail.name,
      description: flowDetail.description,
      isActive: flowDetail.isActive,
      channelIds: flowDetail.channels.map((item) => item.channelId),
      groupIds: flowDetail.groups.map((item) => item.groupId),
      assignedUserIds: flowDetail.assignedUserIds ?? [],
      initialStatusConfig: flowDetail.initialStatusConfig ?? {},
    })
  }, [flowDetail, isEditMode])

  useEffect(() => {
    if (!resolvedUsers) return
    setFormState((prev) => {
      const allowed = new Set(resolvedUsers.map((user) => user.userId))
      const nextAssigned = prev.assignedUserIds.filter((id) => allowed.has(id))
      return { ...prev, assignedUserIds: nextAssigned }
    })
  }, [resolvedUsers])


  const handleToggleGroup = (group: UserGroup) => {
    const isSelected = formState.groupIds.includes(group.id)
    if (isSelected) {
      setFormState((prev) => ({
        ...prev,
        groupIds: prev.groupIds.filter((id) => id !== group.id),
        assignedUserIds: prev.assignedUserIds.filter((id) => {
          const user = resolvedUsers?.find((u) => u.userId === id)
          return user && !user.groupIds.includes(group.id)
        }),
      }))
    } else {
      setFormState((prev) => {
        const groupUsers = usersByGroup.get(group.id) ?? []
        const newUserIds = groupUsers.map((u) => u.userId)
        return {
          ...prev,
          groupIds: [...prev.groupIds, group.id],
          assignedUserIds: [...new Set([...prev.assignedUserIds, ...newUserIds])],
        }
      })
    }
  }

  const handleToggleChannel = (channel: AssignmentFlowChannelOption) => {
    const isSelected = formState.channelIds.includes(channel.channelId)
    if (isSelected) {
      setFormState((prev) => ({
        ...prev,
        channelIds: prev.channelIds.filter((id) => id !== channel.channelId),
      }))
    } else {
      setFormState((prev) => ({
        ...prev,
        channelIds: [...prev.channelIds, channel.channelId],
      }))
    }
  }

  const handleSelectUsers = (userIds: string[]) => {
    setFormState((prev) => ({
      ...prev,
      assignedUserIds: userIds,
    }))
  }

  const handleSelectAllChannels = () => {
    const allChannelIds = filteredChannelOptions.map((ch) => ch.channelId)
    setFormState((prev) => ({
      ...prev,
      channelIds: allChannelIds,
    }))
  }

  const handleDeselectAllChannels = () => {
    setFormState((prev) => ({
      ...prev,
      channelIds: [],
    }))
  }

  const handleSelectAllGroups = () => {
    const allGroupIds = filteredGroupOptions.map((g) => g.id)
    setFormState((prev) => {
      const allUserIds = new Set<string>()
      allGroupIds.forEach((groupId) => {
        const groupUsers = usersByGroup.get(groupId) ?? []
        groupUsers.forEach((user) => allUserIds.add(user.userId))
      })
      return {
        ...prev,
        groupIds: allGroupIds,
        assignedUserIds: Array.from(allUserIds),
      }
    })
  }

  const handleDeselectAllGroups = () => {
    setFormState((prev) => ({
      ...prev,
      groupIds: [],
      assignedUserIds: [],
    }))
  }

  const handleInitialStatusChange = (
    field: keyof FlowInitialStatusConfig,
    statusId: string | null,
    groupTypes?: UserGroupType[],
  ) => {
    setFormState((prev) => {
      const currentConfig = prev.initialStatusConfig || {}
      const newItem: FlowInitialStatusItem | null = statusId
        ? {
          statusId,
          groupTypes: groupTypes && groupTypes.length > 0 ? groupTypes : undefined,
        }
        : null

      return {
        ...prev,
        initialStatusConfig: {
          ...currentConfig,
          [field]: newItem,
        },
      }
    })
  }

  const handleInitialStatusGroupTypesChange = (
    field: keyof FlowInitialStatusConfig,
    groupTypes: UserGroupType[],
  ) => {
    setFormState((prev) => {
      const currentConfig = prev.initialStatusConfig || {}
      const currentItem = currentConfig[field] as FlowInitialStatusItem | null | undefined

      if (!currentItem?.statusId) {
        // Nếu chưa có statusId, không cập nhật
        return prev
      }

      return {
        ...prev,
        initialStatusConfig: {
          ...currentConfig,
          [field]: {
            ...currentItem,
            groupTypes: groupTypes.length > 0 ? groupTypes : undefined,
          },
        },
      }
    })
  }

  const validateGroupTypes = (): boolean => {
    const config = formState.initialStatusConfig
    const selectedGroups = groupOptions.filter((g) => formState.groupIds.includes(g.id))
    const selectedGroupTypes = new Set(selectedGroups.map((g) => g.type))

    const checkConfig = (field: keyof FlowInitialStatusConfig, label: string): boolean => {
      const item = config[field] as FlowInitialStatusItem | null | undefined
      if (item?.groupTypes && item.groupTypes.length > 0) {
        const hasMatchingGroup = item.groupTypes.some((type) => selectedGroupTypes.has(type))
        if (!hasMatchingGroup) {
          const typeLabels = item.groupTypes.map((t) => getGroupTypeLabel(t)).join(", ")
          showToast({
            title: "Lỗi xác thực",
            content: `${label}: Đã chọn loại nhóm "${typeLabels}" nhưng không có nhóm nào thuộc loại này trong danh sách nhóm tiếp nhận`,
            type: "ERROR",
            status: "failed",
          })
          return false
        }
      }
      return true
    }

    return (
      checkConfig("default", "Mặc định") &&
      checkConfig("newCustomer", "Khách hàng mới") &&
      checkConfig("existingCustomer", "Khách hàng cũ")
    )
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setIsSubmitting(true)

    try {
      if (!formState.channelIds.length) {
        showToast({
          title: "Lỗi xác thực",
          content: "Vui lòng chọn ít nhất một page",
          type: "ERROR",
          status: "failed",
        })
        setIsSubmitting(false)
        return
      }
      if (!formState.groupIds.length) {
        showToast({
          title: "Lỗi xác thực",
          content: "Vui lòng chọn ít nhất một nhóm",
          type: "ERROR",
          status: "failed",
        })
        setIsSubmitting(false)
        return
      }
      if (!formState.assignedUserIds.length) {
        showToast({
          title: "Lỗi xác thực",
          content: "Vui lòng chọn ít nhất một thành viên xử lý",
          type: "ERROR",
          status: "failed",
        })
        setIsSubmitting(false)
        return
      }

      // Validate groupTypes trong initialStatusConfig
      if (!validateGroupTypes()) {
        setIsSubmitting(false)
        return
      }

      if (isEditMode && flowId) {
        await updateTelesalesFlowAssignment(flowId, formState)
        showToast({
          title: "Thành công",
          content: "Cấu hình luồng phân phối đã được cập nhật thành công",
          type: "SUCCESS",
          status: "success",
        })
        onSuccess()
      } else {
        const newFlow = await createTelesalesFlowAssignment(formState)
        showToast({
          title: "Thành công",
          content: "Cấu hình luồng phân phối đã được tạo thành công",
          type: "SUCCESS",
          status: "success",
        })
        // Pass the new flow ID to switch to edit mode
        onSuccess(newFlow.id)
      }
    } catch (error: any) {
      showToast({
        title: "Lỗi",
        content: error?.message ?? "Không thể lưu cấu hình. Vui lòng thử lại sau",
        type: "ERROR",
        status: "failed",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!isEditMode || !flowId) return

    const confirmed = window.confirm(
      "Bạn có chắc chắn muốn xóa cấu hình phân phối này? Hành động này không thể hoàn tác.",
    )

    if (!confirmed) return

    setIsDeleting(true)
    try {
      await deleteTelesalesFlowAssignment(flowId)
      showToast({
        title: "Thành công",
        content: "Đã xóa cấu hình phân phối",
        type: "SUCCESS",
        status: "success",
      })
      onSuccess()
    } catch (error: any) {
      showToast({
        title: "Lỗi",
        content: error?.message ?? "Không thể xóa cấu hình. Vui lòng thử lại sau",
        type: "ERROR",
        status: "failed",
      })
    } finally {
      setIsDeleting(false)
    }
  }


  return (
    <div className="bg-white border border-line rounded-md overflow-hidden">
      <form className="p-3 space-y-4" onSubmit={handleSubmit}>
        {(loadingDetail && isEditMode) ? (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <FiLoader className="animate-spin" />
            Đang tải dữ liệu cấu hình...
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-600">
                Tên luồng
                <input
                  type="text"
                  value={formState.name}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, name: e.target.value }))
                  }
                  className="mt-1 w-full border border-line rounded px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
                  placeholder="VD: Luồng phân phối page miền Tây"
                  required
                />
              </label>
              <label className="block text-sm font-semibold text-slate-600">
                Mô tả
                <textarea
                  value={formState.description ?? ""}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="mt-1 w-full border border-line rounded px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
                  rows={2}
                  placeholder="Ghi chú nhanh về các page / nhóm xử lý trong luồng này"
                />
              </label>
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600">
                <input
                  type="checkbox"
                  checked={formState.isActive}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      isActive: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border border-line"
                />
                Luồng đang hoạt động
              </label>
            </div>

            <div className="space-y-2 mb-2">
              <div className="text-sm font-semibold text-slate-600">Thông tin tổng quan</div>
              <div className="grid grid-cols-3 gap-2">
                <SnapshotTile label="Page" value={formState.channelIds.length} />
                <SnapshotTile label="Nhóm" value={formState.groupIds.length} />
                <SnapshotTile label="Thành viên" value={formState.assignedUserIds.length} />
              </div>
            </div>

            {statusSelectOptions.length > 0 && (
              <section className="space-y-3 rounded border border-line/70 bg-slate-50 p-3">
                <div>
                  <p className="text-sm font-semibold text-slate-700">Trạng thái khởi tạo</p>
                  <p className="text-xs text-slate-500">
                    Quy định trạng thái mặc định khi phân phối dữ liệu mới và cách xử lý khách hàng cũ. Có thể giới hạn phân phối theo loại nhóm.
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <InitialStatusConfigItem
                    label="Mặc định"
                    placeholder="Chọn trạng thái..."
                    statusId={formState.initialStatusConfig.default?.statusId ?? null}
                    groupTypes={formState.initialStatusConfig.default?.groupTypes ?? []}
                    statusOptions={statusSelectOptions}
                    groupTypeOptions={Object.values(UserGroupType)}
                    onStatusChange={(statusId) => handleInitialStatusChange("default", statusId, formState.initialStatusConfig.default?.groupTypes)}
                    onGroupTypesChange={(groupTypes) => handleInitialStatusGroupTypesChange("default", groupTypes)}
                    getGroupTypeLabel={getGroupTypeLabel}
                  />
                  <InitialStatusConfigItem
                    label="Khách hàng mới"
                    placeholder="Theo cấu hình mặc định"
                    statusId={formState.initialStatusConfig.newCustomer?.statusId ?? null}
                    groupTypes={formState.initialStatusConfig.newCustomer?.groupTypes ?? []}
                    statusOptions={statusSelectOptions}
                    groupTypeOptions={Object.values(UserGroupType)}
                    onStatusChange={(statusId) => handleInitialStatusChange("newCustomer", statusId, formState.initialStatusConfig.newCustomer?.groupTypes)}
                    onGroupTypesChange={(groupTypes) => handleInitialStatusGroupTypesChange("newCustomer", groupTypes)}
                    getGroupTypeLabel={getGroupTypeLabel}
                  />
                  <InitialStatusConfigItem
                    label="Khách hàng cũ"
                    placeholder="Theo cấu hình mặc định"
                    statusId={formState.initialStatusConfig.existingCustomer?.statusId ?? null}
                    groupTypes={formState.initialStatusConfig.existingCustomer?.groupTypes ?? []}
                    statusOptions={statusSelectOptions}
                    groupTypeOptions={Object.values(UserGroupType)}
                    onStatusChange={(statusId) => handleInitialStatusChange("existingCustomer", statusId, formState.initialStatusConfig.existingCustomer?.groupTypes)}
                    onGroupTypesChange={(groupTypes) => handleInitialStatusGroupTypesChange("existingCustomer", groupTypes)}
                    getGroupTypeLabel={getGroupTypeLabel}
                  />
                </div>
              </section>
            )}

            <div className="grid grid-cols-2 gap-3">
              <ChannelList
                channels={filteredChannelOptions}
                selectedChannelIds={formState.channelIds}
                onToggle={handleToggleChannel}
                onSelectAll={handleSelectAllChannels}
                onDeselectAll={handleDeselectAllChannels}
                search={channelSearch}
                onSearchChange={setChannelSearch}
                loading={loadingChannels || loadingDetail}
              />

              <GroupList
                groups={filteredGroupOptions}
                selectedGroupIds={formState.groupIds}
                onToggle={handleToggleGroup}
                onSelectAll={handleSelectAllGroups}
                onDeselectAll={handleDeselectAllGroups}
                search={groupSearch}
                onSearchChange={setGroupSearch}
                loading={groupQuery.isLoading}
              />
            </div>

            <section className="bg-slate-50 border border-dashed border-line rounded p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-700">Danh sách thành viên</p>
                  <p className="text-xs text-slate-500">
                    Tự động tổng hợp từ các nhóm đã chọn, có thể loại bỏ thủ công.
                  </p>
                </div>
                {resolvingUsers && <FiLoader className="animate-spin text-slate-500" />}
              </div>
              <UsersByGroupList
                selectedGroupIds={formState.groupIds}
                usersByGroup={usersByGroup}
                groupOptions={groupOptions}
                selectedUserIds={formState.assignedUserIds}
                onChange={handleSelectUsers}
                disabled={!formState.groupIds.length}
              />
            </section>
          </>
        )}

        <div className="rounded border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800 flex gap-2">
          <FiAlertTriangle className="mt-[1px] flex-shrink-0" size={14} />
          <p>
            Khi lưu cấu hình, các page đã chọn sẽ chỉ phân phối về những thành viên bên
            dưới. Một page chỉ thuộc một cấu hình.
          </p>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-line">
          <div className="flex items-center gap-2">
            {isEditMode && flowId && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting || isSubmitting}
                className="px-3 py-2 text-sm rounded border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isDeleting ? (
                  <FiLoader className="animate-spin" />
                ) : (
                  <LuTrash2 size={16} />
                )}
                Xóa
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 text-sm rounded border border-line text-slate-600 hover:bg-slate-50"
            >
              Đóng
            </button>
          </div>
          <button
            type="submit"
            disabled={isSubmitting || isDeleting}
            className="px-3 py-2 text-sm font-medium rounded bg-primary text-white hover:bg-primary-dark disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isSubmitting && <FiLoader className="animate-spin" />}
            {isEditMode ? "Lưu thay đổi" : "Tạo cấu hình"}
          </button>
        </div>
      </form>
    </div>
  )
}

function getGroupTypeLabel(type: UserGroupType): string {
  const labels: Record<UserGroupType, string> = {
    [UserGroupType.DIGITAL_MARKETING]: "Marketing",
    [UserGroupType.SALE]: "Bán hàng",
    [UserGroupType.CUSTOMER_SERVICE]: "Chăm sóc khách hàng",
    [UserGroupType.HR]: "Nhân sự",
    [UserGroupType.ADMIN]: "Quản trị",
    [UserGroupType.SUPPORT]: "Hỗ trợ",
    [UserGroupType.FINANCE]: "Tài chính",
    [UserGroupType.OPERATIONS]: "Vận hành",
    [UserGroupType.OTHER]: "Khác",
  }
  return labels[type] || type
}

function getTypeColorClasses(type: UserGroupType) {
  const colorMap: Record<UserGroupType, { bg: string; text: string }> = {
    [UserGroupType.DIGITAL_MARKETING]: { bg: "bg-purple-50 text-purple-700 ring-1 ring-purple-200", text: "" },
    [UserGroupType.SALE]: { bg: "bg-blue-50 text-blue-700 ring-1 ring-blue-200", text: "" },
    [UserGroupType.CUSTOMER_SERVICE]: { bg: "bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200", text: "" },
    [UserGroupType.HR]: { bg: "bg-pink-50 text-pink-700 ring-1 ring-pink-200", text: "" },
    [UserGroupType.ADMIN]: { bg: "bg-red-50 text-red-700 ring-1 ring-red-200", text: "" },
    [UserGroupType.SUPPORT]: { bg: "bg-green-50 text-green-700 ring-1 ring-green-200", text: "" },
    [UserGroupType.FINANCE]: { bg: "bg-yellow-50 text-yellow-700 ring-1 ring-yellow-200", text: "" },
    [UserGroupType.OPERATIONS]: { bg: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200", text: "" },
    [UserGroupType.OTHER]: { bg: "bg-gray-50 text-gray-700 ring-1 ring-gray-200", text: "" }
  }

  return colorMap[type] || colorMap[UserGroupType.OTHER]
}

function SnapshotTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded border border-line bg-slate-50 px-3 py-2">
      <p className="text-[0.7rem] uppercase tracking-wide text-slate-500 font-semibold">
        {label}
      </p>
      <p className="text-xl font-bold text-slate-800">{value}</p>
    </div>
  )
}


type ChannelListProps = {
  channels: AssignmentFlowChannelOption[]
  selectedChannelIds: string[]
  onToggle: (channel: AssignmentFlowChannelOption) => void
  onSelectAll: () => void
  onDeselectAll: () => void
  search: string
  onSearchChange: (value: string) => void
  loading?: boolean
}

function ChannelList({
  channels,
  selectedChannelIds,
  onToggle,
  onSelectAll,
  onDeselectAll,
  search,
  onSearchChange,
  loading,
}: ChannelListProps) {
  const allSelected = channels.length > 0 && selectedChannelIds.length === channels.length
  const someSelected = selectedChannelIds.length > 0 && selectedChannelIds.length < channels.length

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-semibold text-slate-600">Chọn page (channel)</label>
        <div className="flex items-center gap-1">
          {channels.length > 0 && (
            <>
              {!allSelected && (
                <button
                  type="button"
                  onClick={onSelectAll}
                  className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded border border-line transition-colors"
                >
                  Chọn tất cả
                </button>
              )}
              {(allSelected || someSelected) && (
                <button
                  type="button"
                  onClick={onDeselectAll}
                  className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded border border-line transition-colors"
                >
                  Bỏ chọn tất cả
                </button>
              )}
            </>
          )}
        </div>
      </div>
      <div className="relative">
        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Tìm theo tên hoặc ID page..."
          className="w-full pl-9 pr-3 py-2 text-sm border border-line rounded focus:border-primary focus:outline-none"
        />
      </div>
      <div className="border border-line rounded max-h-[400px] overflow-y-auto custom-scrollbar">
        {loading ? (
          <div className="p-4 text-center text-sm text-slate-500">
            <FiLoader className="animate-spin mx-auto mb-2" />
            Đang tải...
          </div>
        ) : channels.length === 0 ? (
          <div className="p-4 text-center text-sm text-slate-500">
            {search ? "Không tìm thấy page nào" : "Chưa có page nào"}
          </div>
        ) : (
          <div className="divide-y divide-line">
            {channels.map((channel) => {
              const isSelected = selectedChannelIds.includes(channel.channelId)
              const avatarUrl = channel.providerId
                ? `https://graph.facebook.com/v19.0/${channel.providerId}/picture?type=large`
                : null
              return (
                <button
                  key={channel.channelId}
                  type="button"
                  onClick={() => onToggle(channel)}
                  className={`w-full p-3 text-left hover:bg-slate-50 transition-colors flex items-center gap-3 ${isSelected ? "bg-primary/5 border-l-2 border-l-primary" : ""
                    }`}
                >
                  {avatarUrl && (
                    <div className="flex-shrink-0">
                      <Image
                        src={avatarUrl}
                        alt={channel.providerName || ""}
                        width={40}
                        height={40}
                        className="rounded-full"
                        unoptimized
                      />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {channel.providerName || "Không có tên"}
                    </p>
                    {channel.providerId && (
                      <p className="text-xs text-slate-500 truncate">ID: {channel.providerId}</p>
                    )}
                  </div>
                  {isSelected && (
                    <div className="flex-shrink-0 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                      <div className="w-2 h-2 rounded-full bg-white" />
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

type GroupListProps = {
  groups: UserGroup[]
  selectedGroupIds: string[]
  onToggle: (group: UserGroup) => void
  onSelectAll: () => void
  onDeselectAll: () => void
  search: string
  onSearchChange: (value: string) => void
  loading?: boolean
}

function GroupList({
  groups,
  selectedGroupIds,
  onToggle,
  onSelectAll,
  onDeselectAll,
  search,
  onSearchChange,
  loading,
}: GroupListProps) {
  const allSelected = groups.length > 0 && selectedGroupIds.length === groups.length
  const someSelected = selectedGroupIds.length > 0 && selectedGroupIds.length < groups.length

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-semibold text-slate-600">Nhóm tiếp nhận</label>
        <div className="flex items-center gap-1">
          {groups.length > 0 && (
            <>
              {!allSelected && (
                <button
                  type="button"
                  onClick={onSelectAll}
                  className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded border border-line transition-colors"
                >
                  Chọn tất cả
                </button>
              )}
              {(allSelected || someSelected) && (
                <button
                  type="button"
                  onClick={onDeselectAll}
                  className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded border border-line transition-colors"
                >
                  Bỏ chọn tất cả
                </button>
              )}
            </>
          )}
        </div>
      </div>
      <div className="relative">
        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Tìm theo tên hoặc loại nhóm..."
          className="w-full pl-9 pr-3 py-2 text-sm border border-line rounded focus:border-primary focus:outline-none"
        />
      </div>
      <div className="border border-line rounded max-h-[400px] overflow-y-auto custom-scrollbar">
        {loading ? (
          <div className="p-4 text-center text-sm text-slate-500">
            <FiLoader className="animate-spin mx-auto mb-2" />
            Đang tải...
          </div>
        ) : groups.length === 0 ? (
          <div className="p-4 text-center text-sm text-slate-500">
            {search ? "Không tìm thấy nhóm nào" : "Chưa có nhóm nào"}
          </div>
        ) : (
          <div className="divide-y divide-line">
            {groups.map((group, index) => {
              const isSelected = selectedGroupIds.includes(group.id)
              const typeColors = getTypeColorClasses(group.type)
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => onToggle(group)}
                  className={`w-full p-3 text-left hover:bg-slate-50 transition-colors flex items-center gap-3 ${isSelected ? "bg-primary/5 border-l-2 border-l-primary" : ""
                    }`}
                >
                  <div className="flex-shrink-0 w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center">
                    <span className="text-xs font-semibold text-slate-600">{index + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {group.name}
                      </p>
                      <span className={`px-2 py-0.5 text-[0.75rem] font-semibold rounded-full whitespace-nowrap ${typeColors.bg}`}>
                        {getGroupTypeLabel(group.type)}
                      </span>
                    </div>
                  </div>
                  {isSelected && (
                    <div className="flex-shrink-0 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                      <div className="w-2 h-2 rounded-full bg-white" />
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

type UsersByGroupListProps = {
  selectedGroupIds: string[]
  usersByGroup: Map<string, AssignmentFlowUserDto[]>
  groupOptions: UserGroup[]
  selectedUserIds: string[]
  onChange: (ids: string[]) => void
  disabled?: boolean
}

function UsersByGroupList({
  selectedGroupIds,
  usersByGroup,
  groupOptions,
  selectedUserIds,
  onChange,
  disabled,
}: UsersByGroupListProps) {
  if (selectedGroupIds.length === 0) {
    return (
      <p className="text-xs text-slate-500">
        Vui lòng chọn nhóm để xem danh sách thành viên.
      </p>
    )
  }

  const toggleUser = (userId: string) => {
    if (selectedUserIds.includes(userId)) {
      onChange(selectedUserIds.filter((id) => id !== userId))
    } else {
      onChange([...selectedUserIds, userId])
    }
  }

  const handleSelectAllInGroup = (groupId: string) => {
    const users = usersByGroup.get(groupId) ?? []
    const groupUserIds = users.map((u) => u.userId)
    const newSelectedIds = [...new Set([...selectedUserIds, ...groupUserIds])]
    onChange(newSelectedIds)
  }

  const handleDeselectAllInGroup = (groupId: string) => {
    const users = usersByGroup.get(groupId) ?? []
    const groupUserIds = new Set(users.map((u) => u.userId))
    const newSelectedIds = selectedUserIds.filter((id) => !groupUserIds.has(id))
    onChange(newSelectedIds)
  }

  return (
    <div className="space-y-4">
      {selectedGroupIds.map((groupId) => {
        const group = groupOptions.find((g) => g.id === groupId)
        const users = usersByGroup.get(groupId) ?? []
        const typeColors = getTypeColorClasses(group?.type || UserGroupType.OTHER)

        // Hiển thị thông báo nếu group không có user
        if (users.length === 0) {
          return (
            <div
              key={groupId}
              className="border-b border-line pb-4 last:border-b-0 last:pb-0"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 text-xs rounded whitespace-nowrap ${typeColors.bg}`}>
                    {getGroupTypeLabel(group?.type || UserGroupType.OTHER)}
                  </span>
                  <p className="text-xs font-semibold text-slate-700">{group?.name || "Nhóm"}</p>
                  <span className="text-xs text-slate-500">({users.length} thành viên)</span>
                </div>
              </div>
              <div className="rounded border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800 flex gap-2">
                <FiAlertTriangle className="mt-[1px] flex-shrink-0" size={14} />
                <p>
                  Nhóm này không có thành viên nào. Vui lòng thêm thành viên vào nhóm trước khi sử dụng.
                </p>
              </div>
            </div>

          )
        }

        const groupUserIds = users.map((u) => u.userId)
        const allSelected = groupUserIds.every((id) => selectedUserIds.includes(id))

        return (
          <div key={groupId} className="border-b border-line pb-4 last:border-b-0 last:pb-0">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 text-xs rounded whitespace-nowrap ${typeColors.bg}`}>
                  {getGroupTypeLabel(group?.type || UserGroupType.OTHER)}
                </span>
                <p className="text-xs font-semibold text-slate-700">{group?.name || "Nhóm"}</p>
                <span className="text-xs text-slate-500">({users.length} thành viên)</span>
              </div>
              {!allSelected ? (
                <button
                  type="button"
                  onClick={() => handleSelectAllInGroup(groupId)}
                  disabled={disabled}
                  className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded border border-line transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  Chọn tất cả
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleDeselectAllInGroup(groupId)}
                  disabled={disabled}
                  className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded border border-line transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  Bỏ chọn tất cả
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {users.map((user) => {
                const isSelected = selectedUserIds.includes(user.userId)
                return (
                  <button
                    key={user.userId}
                    type="button"
                    disabled={disabled}
                    onClick={() => toggleUser(user.userId)}
                    className={`px-2 py-0.5 rounded border text-xs font-medium transition-colors ${isSelected
                      ? "border-primary bg-primary text-white"
                      : "border-line bg-white text-slate-700 hover:border-primary"
                      } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
                  >
                    {user.fullName ?? user.username ?? user.userId}
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

type InitialStatusConfigItemProps = {
  label: string
  placeholder: string
  statusId: string | null
  groupTypes: UserGroupType[]
  statusOptions: Array<{ id: string; label: string }>
  groupTypeOptions: UserGroupType[]
  onStatusChange: (statusId: string | null) => void
  onGroupTypesChange: (groupTypes: UserGroupType[]) => void
  getGroupTypeLabel: (type: UserGroupType) => string
}

function InitialStatusConfigItem({
  label,
  placeholder,
  statusId,
  groupTypes,
  statusOptions,
  groupTypeOptions,
  onStatusChange,
  onGroupTypesChange,
  getGroupTypeLabel,
}: InitialStatusConfigItemProps) {
  const handleToggleGroupType = (type: UserGroupType) => {
    const isSelected = groupTypes.includes(type)
    if (isSelected) {
      onGroupTypesChange(groupTypes.filter((t) => t !== type))
    } else {
      onGroupTypesChange([...groupTypes, type])
    }
  }

  return (
    <div className="space-y-2.5">
      <DefaultSelectDropdown
        label={label}
        placeholder={placeholder}
        value={statusId}
        options={statusOptions}
        onChange={(option) => onStatusChange(option ? option.id : null)}
        getLabel={(opt) => opt.label}
        getValue={(opt) => opt.id}
        searchable={true}
        closeAfterSelect={true}
        allowClear={true}
        usePortal={true}
      />
      {statusId && (
        <div className="space-y-2.5 pt-1">
          <label className="text-xs font-medium text-slate-600 block">
            Giới hạn theo loại nhóm (tùy chọn)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {groupTypeOptions.map((type) => {
              const isSelected = groupTypes.includes(type)
              const typeColors = getTypeColorClasses(type)
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleToggleGroupType(type)}
                  className={`px-2.5 py-1 rounded border text-xs font-medium transition-colors ${isSelected
                    ? `${typeColors.bg} border-current`
                    : "border-line bg-white text-slate-700 hover:border-primary"
                    }`}
                >
                  {getGroupTypeLabel(type)}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

