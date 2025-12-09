"use client"

import { useEffect, useMemo, useState } from "react"
import {
  createTelesalesFlowAssignment,
  updateTelesalesFlowAssignment,
  deleteTelesalesFlowAssignment,
  updateFlowUserAssignment,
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
import { UserGroup, UserGroupRole, UserGroupType } from "@/features/user-group/types"
import { useQuery } from "@tanstack/react-query"
import { FiAlertTriangle, FiLoader, FiSearch } from "react-icons/fi"
import { LuTrash2 } from "react-icons/lu"
import Image from "next/image"
import { queryClientParams } from "@/lib/server"
import { getAllTelesalesTaskStatuses } from "@/features/telesales/services/telesales-task-status.service"
import { TELESALES_TASK_STATUS_KEY } from "@/lib/constants/query-key"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { getAllProducts } from "@/features/products/services/product-service"
import { Product } from "@/features/products/types/product.types"
import { getFacebookPictureUrl } from "@/lib/constants/facebook"

type AssignmentFlowEditorPanelProps = {
  action: "add" | "edit"
  flowId?: string
  onClose: () => void
  onSuccess: (newFlowId?: string) => void
}

type UserResponsibility = {
  canReceiveTasks: boolean
  canManageTasks: boolean
  isEnabled?: boolean
}

type FormState = {
  name: string
  description?: string
  isActive: boolean
  channelIds: string[]
  groupIds: string[]
  productIds: string[]
  assignedUserIds: string[]
  userResponsibilities: Map<string, UserResponsibility>
  initialStatusConfig: FlowInitialStatusConfig
}

const initialState: FormState = {
  name: "",
  description: "",
  isActive: true,
  channelIds: [],
  groupIds: [],
  productIds: [],
  assignedUserIds: [],
  userResponsibilities: new Map(),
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
  const [productSearch, setProductSearch] = useState("")

  // Load products
  const productsQuery = useQuery<PaginatedResult<Product>, Error>({
    queryKey: ["products", "all"],
    queryFn: () => getAllProducts({ page: 1, limit: 500 }),
    ...queryClientParams,
  })

  const productOptions = useMemo(() => {
    const products = productsQuery.data?.data ?? []
    // Filter chỉ lấy products đang active
    return products.filter((p) => p.isActive)
  }, [productsQuery.data?.data])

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

  const filteredProductOptions = useMemo(() => {
    if (!productSearch.trim()) return productOptions
    const searchLower = productSearch.toLowerCase()
    return productOptions.filter(
      (product) =>
        product.name.toLowerCase().includes(searchLower) ||
        product.taxName?.toLowerCase().includes(searchLower) ||
        product.category?.name?.toLowerCase().includes(searchLower),
    )
  }, [productOptions, productSearch])

  const { data: resolvedUsers, isFetching: resolvingUsers } = useResolveTelesalesFlowUsersQuery(
    formState.groupIds.length ? { groupIds: formState.groupIds } : undefined,
  )

  // Group users by groupId
  const usersByGroup = useMemo(() => {
    if (!resolvedUsers) return new Map<string, AssignmentFlowUserDto[]>()
    const map = new Map<string, AssignmentFlowUserDto[]>()
    resolvedUsers.forEach((user) => {
      if (user.groups && Array.isArray(user.groups)) {
        user.groups.forEach((group) => {
          if (!map.has(group.groupId)) {
            map.set(group.groupId, [])
          }
          map.get(group.groupId)!.push(user)
        })
      }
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
    // Load userResponsibilities từ API (nếu có) hoặc mặc định canReceiveTasks = false
    const userResponsibilitiesMap = new Map<string, UserResponsibility>()

    // Nếu API trả về userResponsibilities, dùng giá trị từ API
    if (flowDetail.userResponsibilities && flowDetail.userResponsibilities.length > 0) {
      flowDetail.userResponsibilities.forEach((resp) => {
        userResponsibilitiesMap.set(resp.userId, {
          canReceiveTasks: resp.canReceiveTasks ?? false,
          canManageTasks: resp.canManageTasks ?? false,
          isEnabled: resp.isEnabled ?? true, // Mặc định true nếu không có
        })
      })
    }

    // Đảm bảo tất cả users trong assignedUserIds đều có trong map (mặc định false nếu chưa có)
    flowDetail.assignedUserIds?.forEach((userId) => {
      if (!userResponsibilitiesMap.has(userId)) {
        userResponsibilitiesMap.set(userId, {
          canReceiveTasks: false,
          canManageTasks: false,
          isEnabled: true, // Mặc định true
        })
      }
    })

    // Tính lại assignedUserIds dựa trên userResponsibilities để bao gồm tất cả users có canReceiveTasks hoặc canManageTasks
    // Điều này đảm bảo users có canManageTasks = true nhưng canReceiveTasks = false cũng được hiển thị
    const activeUserIds = Array.from(userResponsibilitiesMap.entries())
      .filter(([, resp]) => resp.canReceiveTasks || resp.canManageTasks)
      .map(([userId]) => userId)

    // Debug: Log để kiểm tra 
    const channelIds = flowDetail.channels?.map((item) => item.channelId) ?? []

    setFormState({
      name: flowDetail.name,
      description: flowDetail.description,
      isActive: flowDetail.isActive,
      channelIds: channelIds,
      groupIds: flowDetail.groups.map((item) => item.groupId),
      productIds: flowDetail.products?.map((item) => item.productId) ?? [],
      assignedUserIds: activeUserIds, // Dùng activeUserIds thay vì flowDetail.assignedUserIds
      userResponsibilities: userResponsibilitiesMap,
      initialStatusConfig: flowDetail.initialStatusConfig ?? {},
    })
  }, [flowDetail, isEditMode])

  // Debug: Log formState.channelIds khi render
  useEffect(() => {
    console.log("Render - formState.channelIds:", formState.channelIds)
    console.log("Render - filteredChannelOptions channelIds:", filteredChannelOptions.map(c => c.channelId))
  }, [formState.channelIds, filteredChannelOptions])

  useEffect(() => {
    if (!resolvedUsers) return
    setFormState((prev) => {
      const allowed = new Set(resolvedUsers.map((user) => user.userId))
      const nextAssigned = prev.assignedUserIds.filter((id) => allowed.has(id))
      // Xóa responsibilities của user không còn trong danh sách
      const nextResponsibilities = new Map(prev.userResponsibilities)
      nextAssigned.forEach((id) => {
        if (!nextResponsibilities.has(id)) {
          // Mặc định: canReceiveTasks = false, canManageTasks = false
          nextResponsibilities.set(id, {
            canReceiveTasks: false,
            canManageTasks: false,
          })
        }
      })
      // Xóa responsibilities của user không còn trong assignedUserIds
      Array.from(nextResponsibilities.keys()).forEach((id) => {
        if (!nextAssigned.includes(id)) {
          nextResponsibilities.delete(id)
        }
      })
      return {
        ...prev,
        assignedUserIds: nextAssigned,
        userResponsibilities: nextResponsibilities,
      }
    })
  }, [resolvedUsers])


  const handleToggleGroup = (group: UserGroup) => {
    const isSelected = formState.groupIds.includes(group.id)
    if (isSelected) {
      setFormState((prev) => {
        const groupUsers = usersByGroup.get(group.id) ?? []
        const groupUserIds = new Set(groupUsers.map((u) => u.userId))
        const nextAssigned = prev.assignedUserIds.filter((id) => !groupUserIds.has(id))
        const nextResponsibilities = new Map(prev.userResponsibilities)
        groupUserIds.forEach((id) => {
          nextResponsibilities.delete(id)
        })
        return {
          ...prev,
          groupIds: prev.groupIds.filter((id) => id !== group.id),
          assignedUserIds: nextAssigned,
          userResponsibilities: nextResponsibilities,
        }
      })
    } else {
      setFormState((prev) => {
        const groupUsers = usersByGroup.get(group.id) ?? []
        const newUserIds = groupUsers.map((u) => u.userId)
        const nextResponsibilities = new Map(prev.userResponsibilities)
        // Mặc định user không enable khi thêm group
        newUserIds.forEach((id) => {
          if (!nextResponsibilities.has(id)) {
            nextResponsibilities.set(id, {
              canReceiveTasks: false,
              canManageTasks: false,
              isEnabled: true, // Mặc định true
            })
          }
        })
        return {
          ...prev,
          groupIds: [...prev.groupIds, group.id],
          assignedUserIds: [...new Set([...prev.assignedUserIds, ...newUserIds])],
          userResponsibilities: nextResponsibilities,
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

  const handleToggleProduct = (product: Product) => {
    const isSelected = formState.productIds.includes(product.id)
    if (isSelected) {
      setFormState((prev) => ({
        ...prev,
        productIds: prev.productIds.filter((id) => id !== product.id),
      }))
    } else {
      setFormState((prev) => ({
        ...prev,
        productIds: [...prev.productIds, product.id],
      }))
    }
  }

  const handleToggleUser = (userId: string, isLeadOrManager: boolean) => {
    setFormState((prev) => {
      const responsibilities = prev.userResponsibilities.get(userId) || {
        canReceiveTasks: false,
        canManageTasks: false,
        isEnabled: true,
      }
      const nextResponsibilities = new Map(prev.userResponsibilities)

      if (isLeadOrManager) {
        // Logic cho Lead/Manager: 3 trạng thái
        // Trạng thái 1: canReceiveTasks = true, canManageTasks = true
        // Trạng thái 2: canReceiveTasks = false, canManageTasks = true
        // Trạng thái 3: canReceiveTasks = false, canManageTasks = false (disabled)

        const isActive = responsibilities.canReceiveTasks || responsibilities.canManageTasks

        if (!isActive) {
          // Chưa active -> Trạng thái 1: enable cả 2
          nextResponsibilities.set(userId, {
            canReceiveTasks: true,
            canManageTasks: true,
            isEnabled: true, // Mặc định true khi enable
          })
        } else {
          // Đã active -> chuyển trạng thái
          if (responsibilities.canReceiveTasks && responsibilities.canManageTasks) {
            // Trạng thái 1 -> Trạng thái 2: bỏ canReceiveTasks, giữ canManageTasks
            nextResponsibilities.set(userId, {
              ...responsibilities,
              canReceiveTasks: false,
              canManageTasks: true,
            })
          } else if (!responsibilities.canReceiveTasks && responsibilities.canManageTasks) {
            // Trạng thái 2 -> Trạng thái 3: bỏ hẳn
            nextResponsibilities.set(userId, {
              ...responsibilities,
              canReceiveTasks: false,
              canManageTasks: false,
            })
          } else {
            // Trạng thái 3 -> Trạng thái 1: enable cả 2
            nextResponsibilities.set(userId, {
              canReceiveTasks: true,
              canManageTasks: true,
              isEnabled: true,
            })
          }
        }
      } else {
        // Logic cho User thường: 2 trạng thái
        // Trạng thái 1: canReceiveTasks = true
        // Trạng thái 2: disabled

        if (!responsibilities.canReceiveTasks) {
          // Disabled -> enable
          nextResponsibilities.set(userId, {
            canReceiveTasks: true,
            canManageTasks: false,
            isEnabled: true, // Mặc định true khi enable
          })
        } else {
          // Enabled -> disable
          nextResponsibilities.set(userId, {
            ...responsibilities,
            canReceiveTasks: false,
            canManageTasks: false,
          })
        }
      }

      // Tính lại assignedUserIds dựa trên canReceiveTasks hoặc canManageTasks
      const activeUserIds = Array.from(nextResponsibilities.entries())
        .filter(([, resp]) => resp.canReceiveTasks || resp.canManageTasks)
        .map(([userId]) => userId)

      return {
        ...prev,
        assignedUserIds: activeUserIds,
        userResponsibilities: nextResponsibilities,
      }
    })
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

  const handleSelectAllProducts = () => {
    const allProductIds = filteredProductOptions.map((p) => p.id)
    setFormState((prev) => ({
      ...prev,
      productIds: allProductIds,
    }))
  }

  const handleDeselectAllProducts = () => {
    setFormState((prev) => ({
      ...prev,
      productIds: [],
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
    
    // Đóng tất cả dropdown đang mở trước khi submit để tránh lỗi insertBefore
    // Dispatch custom event để tất cả dropdown đóng
    window.dispatchEvent(new CustomEvent("close-all-dropdowns"))
    
    // Đợi một chút để dropdown đóng hoàn toàn trước khi submit
    await new Promise((resolve) => setTimeout(resolve, 100))
    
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
      // Kiểm tra có ít nhất một user được enable (canReceiveTasks = true hoặc canManageTasks = true)
      const enabledUserCount = Array.from(formState.userResponsibilities.values()).filter(
        (r) => r.canReceiveTasks || r.canManageTasks
      ).length
      if (enabledUserCount === 0) {
        showToast({
          title: "Lỗi xác thực",
          content: "Vui lòng bật ít nhất một thành viên để nhận task hoặc quản lý task",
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

      // Chuyển userResponsibilities từ Map sang array
      const userResponsibilities = Array.from(formState.userResponsibilities.entries()).map(([userId, resp]) => ({
        userId,
        canReceiveTasks: resp.canReceiveTasks,
        canManageTasks: resp.canManageTasks,
        isEnabled: resp.isEnabled ?? true, // Giữ nguyên giá trị isEnabled
      }))

      // Tính lại assignedUserIds dựa trên canReceiveTasks hoặc canManageTasks
      const enabledUserIds = userResponsibilities
        .filter((r) => r.canReceiveTasks || r.canManageTasks)
        .map((r) => r.userId)

      const payload = {
        ...formState,
        assignedUserIds: enabledUserIds,
        userResponsibilities,
      }

      if (isEditMode && flowId) {
        await updateTelesalesFlowAssignment(flowId, payload)
        showToast({
          title: "Thành công",
          content: "Cấu hình luồng phân phối đã được cập nhật thành công",
          type: "SUCCESS",
          status: "success",
        })
        onSuccess()
      } else {
        const newFlow = await createTelesalesFlowAssignment(payload)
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
              <div className="grid grid-cols-4 gap-2">
                <SnapshotTile label="Page" value={formState.channelIds.length} />
                <SnapshotTile label="Nhóm" value={formState.groupIds.length} />
                <SnapshotTile label="Sản phẩm" value={formState.productIds.length} />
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

            <div className="grid grid-cols-3 gap-3">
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

              <ProductList
                products={filteredProductOptions}
                selectedProductIds={formState.productIds}
                onToggle={handleToggleProduct}
                onSelectAll={handleSelectAllProducts}
                onDeselectAll={handleDeselectAllProducts}
                search={productSearch}
                onSearchChange={setProductSearch}
                loading={productsQuery.isLoading}
              />
            </div>

            <section className="bg-slate-50 border border-dashed border-line rounded">
              <div className="p-3 flex items-center justify-between">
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
                userResponsibilities={formState.userResponsibilities}
                onToggleUser={handleToggleUser}
                disabled={!formState.groupIds.length}
                flowId={flowId}
                isEditMode={isEditMode}
                onUpdateUserEnabled={(userId, enabled, canReceiveTasks) => {
                  setFormState((prev) => {
                    const nextResponsibilities = new Map(prev.userResponsibilities)
                    const currentResp = nextResponsibilities.get(userId)
                    if (currentResp) {
                      nextResponsibilities.set(userId, {
                        ...currentResp,
                        isEnabled: enabled,
                        ...(canReceiveTasks !== undefined && { canReceiveTasks }),
                      })
                    }
                    // Tính lại assignedUserIds
                    const activeUserIds = Array.from(nextResponsibilities.entries())
                      .filter(([, resp]) => resp.canReceiveTasks || resp.canManageTasks)
                      .map(([userId]) => userId)
                    return {
                      ...prev,
                      assignedUserIds: activeUserIds,
                      userResponsibilities: nextResponsibilities,
                    }
                  })
                }}
              />
            </section>
          </>
        )}

        <div className="rounded border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800 flex gap-2">
          <FiAlertTriangle className="mt-[1px] shrink-0" size={14} />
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
              const avatarUrl = channel.providerId ? getFacebookPictureUrl(channel.providerId, "large") : null
              return (
                <button
                  key={channel.channelId}
                  type="button"
                  onClick={() => onToggle(channel)}
                  className={`w-full p-3 text-left hover:bg-slate-50 transition-colors flex items-center gap-3 ${isSelected ? "bg-primary/5 border-l-2 border-l-primary" : ""
                    }`}
                >
                  {avatarUrl && (
                    <div className="shrink-0">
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
                    <div className="shrink-0 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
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
                  <div className="shrink-0 w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center">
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
                    <div className="shrink-0 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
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
  userResponsibilities: Map<string, UserResponsibility>
  onToggleUser: (userId: string, isLeadOrManager: boolean) => void
  disabled?: boolean
  flowId?: string
  isEditMode: boolean
  onUpdateUserEnabled: (userId: string, enabled: boolean, canReceiveTasks?: boolean) => void
}

function UsersByGroupList({
  selectedGroupIds,
  usersByGroup,
  groupOptions,
  selectedUserIds,
  userResponsibilities,
  onToggleUser,
  disabled,
  flowId,
  isEditMode,
  onUpdateUserEnabled,
}: UsersByGroupListProps) {
  const [hoveredUserKey, setHoveredUserKey] = useState<string | null>(null)

  if (selectedGroupIds.length === 0) {
    return (
      <p className="text-xs text-slate-500">
        Vui lòng chọn nhóm để xem danh sách thành viên.
      </p>
    )
  }

  const handleSelectAllInGroup = (groupId: string) => {
    const users = usersByGroup.get(groupId) ?? []
    users.forEach((user) => {
      if (!selectedUserIds.includes(user.userId)) {
        const userGroup = user.groups?.find((g) => g.groupId === groupId)
        const role = userGroup?.role
        const isLeadOrManager = role === "lead" || role === "manager"
        onToggleUser(user.userId, isLeadOrManager)
      }
    })
  }

  const handleDeselectAllInGroup = (groupId: string) => {
    const users = usersByGroup.get(groupId) ?? []
    users.forEach((user) => {
      if (selectedUserIds.includes(user.userId)) {
        const userGroup = user.groups?.find((g) => g.groupId === groupId)
        const role = userGroup?.role
        const isLeadOrManager = role === "lead" || role === "manager"
        onToggleUser(user.userId, isLeadOrManager)
      }
    })
  }

  return (
    <div className="border-t border-line border-dashed ">
      {selectedGroupIds.map((groupId) => {
        const group = groupOptions.find((g) => g.id === groupId)
        const users = usersByGroup.get(groupId) ?? []
        const typeColors = getTypeColorClasses(group?.type || UserGroupType.OTHER)

        // Hiển thị thông báo nếu group không có user
        if (users.length === 0) {
          return (
            <div
              key={groupId}
              className="p-3 py-6 border-b border-line border-dashed last:border-b-0 last:pb-0"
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
                <FiAlertTriangle className="mt-[1px] shrink-0" size={14} />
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
          <div key={groupId} className="p-3 py-6 border-b border-line border-dashed last:border-b-0 last:pb-0">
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
            <div className="space-y-3">
              {(() => {
                // Phân loại users theo role
                const leadOrManagerUsers = users.filter((user) => {
                  const userGroup = user.groups?.find((g) => g.groupId === groupId)
                  const role = userGroup?.role
                  return role === UserGroupRole.LEAD || role === "manager"
                })
                const memberUsers = users.filter((user) => {
                  const userGroup = user.groups?.find((g) => g.groupId === groupId)
                  const role = userGroup?.role
                  return role !== UserGroupRole.LEAD && role !== "manager"
                })

                const renderUserButton = (user: AssignmentFlowUserDto) => {
                  const userGroup = user.groups?.find((g) => g.groupId === groupId)
                  const role = userGroup?.role
                  const isLeadOrManager = role === UserGroupRole.LEAD || role === "manager"
                  const responsibilities = userResponsibilities.get(user.userId) || {
                    canReceiveTasks: false,
                    canManageTasks: false,
                    isEnabled: true,
                  }

                  const isEnabled = responsibilities.isEnabled ?? true
                  // Hiển thị icon cảnh báo khi isEnabled = false và user có canManageTasks hoặc canReceiveTasks
                  const showInfoIcon = !isEnabled && (responsibilities.canManageTasks || responsibilities.canReceiveTasks)

                  // Xác định trạng thái và màu sắc
                  // Ưu tiên check canManageTasks trước (không phụ thuộc vào role)
                  let buttonClasses = ""
                  if (responsibilities.canManageTasks) {
                    // User có quyền quản lý: 3 trạng thái với màu khác nhau
                    if (responsibilities.canReceiveTasks && responsibilities.canManageTasks) {
                      // Trạng thái 1: cả 2 đều true - màu xanh lá (green)
                      buttonClasses = "border-green-700 bg-green-700 text-white"
                    } else if (!responsibilities.canReceiveTasks && responsibilities.canManageTasks) {
                      // Trạng thái 2: chỉ canManageTasks - màu vàng/cam (amber/orange)
                      buttonClasses = "border-amber-700 bg-amber-700 text-white"
                    } else {
                      // Trạng thái 3: disabled - màu xám
                      buttonClasses = "border-line bg-slate-100 text-slate-600"
                    }
                  } else {
                    // User không có quyền quản lý: 2 trạng thái
                    if (responsibilities.canReceiveTasks) {
                      // Trạng thái 1: enabled - màu nhẹ hơn để icon info nổi bật
                      buttonClasses = showInfoIcon
                        ? "border-slate-400 bg-slate-300 text-slate-800"
                        : "border-primary bg-primary text-white"
                    } else {
                      // Trạng thái 2: disabled - màu xám
                      buttonClasses = "border-line bg-slate-100 text-slate-600"
                    }
                  }

                  // Xác định thông tin quyền để hiển thị trong tooltip
                  const getRoleLabel = () => {
                    if (role === "lead") return "Trưởng nhóm"
                    if (role === "manager") return "Quản lý"
                    return "Thành viên"
                  }

                  const getPermissionText = () => {
                    if (isLeadOrManager) {
                      if (responsibilities.canReceiveTasks && responsibilities.canManageTasks) {
                        return "• Có thể nhận task\n• Có thể quản lý task"
                      } else if (!responsibilities.canReceiveTasks && responsibilities.canManageTasks) {
                        return "• Không nhận task\n• Có thể quản lý task"
                      } else {
                        return "• Không tham gia flow"
                      }
                    } else {
                      if (responsibilities.canReceiveTasks) {
                        return "• Có thể nhận task"
                      } else {
                        return "• Không tham gia flow"
                      }
                    }
                  }

                  // Tạo key duy nhất kết hợp userId và groupId để phân biệt user ở các group khác nhau
                  const userKey = `${user.userId}-${groupId}`
                  const isHovered = hoveredUserKey === userKey
                  // Hiển thị icon cảnh báo khi isEnabled = false và user có canManageTasks hoặc canReceiveTasks

                  // Handler để update isEnabled và canReceiveTasks
                  const handleUpdateEnabled = async (newEnabled: boolean) => {
                    if (!flowId || !isEditMode) return
                    try {
                      await updateFlowUserAssignment(
                        flowId,
                        user.userId,
                        newEnabled,
                        responsibilities.canReceiveTasks, // Giữ nguyên canReceiveTasks
                      )
                      // Cập nhật local state thông qua callback
                      onUpdateUserEnabled(user.userId, newEnabled)
                      showToast({
                        title: "Thành công",
                        content: `Đã ${newEnabled ? "kích hoạt" : "vô hiệu hóa"} user thành công`,
                        type: "SUCCESS",
                        status: "success",
                      })
                    } catch (error: any) {
                      showToast({
                        title: "Lỗi",
                        content: error?.message ?? "Không thể cập nhật. Vui lòng thử lại sau",
                        type: "ERROR",
                        status: "failed",
                      })
                    }
                  }

                  return (
                    <div key={userKey} className="relative">
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onToggleUser(user.userId, isLeadOrManager)}
                        onMouseEnter={() => setHoveredUserKey(userKey)}
                        onMouseLeave={() => setHoveredUserKey(null)}
                        className={`px-2 py-[5px] rounded border text-[0.775rem] font-medium transition-colors flex items-center gap-1.5 ${buttonClasses} ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
                      >
                        {showInfoIcon && (
                          <FiAlertTriangle
                            className="text-amber-600 shrink-0"
                            size={14}
                          />
                        )}
                        <span>{user.fullName} - {user.username}</span>
                      </button>
                      {isHovered && (
                        <div className="absolute top-full left-0 mt-1 z-50 px-3 py-2 bg-slate-800 text-white text-xs rounded-md shadow-xl whitespace-pre-line min-w-[220px] border border-slate-700">
                          <div className="absolute -top-1 left-4 w-2 h-2 bg-slate-800 border-l border-t border-slate-700 rotate-45"></div>
                          <div className="font-semibold mb-1.5 text-sm">{user.fullName}</div>
                          <div className="text-slate-400 text-[0.7rem] mb-1.5">{getRoleLabel()}</div>
                          <div className="text-slate-200 leading-relaxed mb-2">{getPermissionText()}</div>
                          {showInfoIcon && (
                            <div className="pt-2 border-t border-slate-600">
                              <div className="text-amber-300 text-[0.7rem] mb-2">
                                Nhân viên đã bị vô hiệu hóa ở màn hình khác
                              </div>
                              {isEditMode && flowId && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleUpdateEnabled(true)
                                  }}
                                  className="w-full px-2 py-1 text-[0.7rem] bg-green-600 hover:bg-green-700 rounded text-white transition-colors"
                                >
                                  Kích hoạt lại user
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                }

                return (
                  <>
                    {/* Lead và Manager */}
                    {leadOrManagerUsers.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                            Trưởng nhóm & Quản lý
                          </span>
                          <div className="flex-1 h-px bg-line" />
                          <span className="text-xs text-slate-500">{leadOrManagerUsers.length}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {leadOrManagerUsers.map(renderUserButton)}
                        </div>
                      </div>
                    )}

                    {/* Member */}
                    {memberUsers.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                            Thành viên
                          </span>
                          <div className="flex-1 h-px bg-line" />
                          <span className="text-xs text-slate-500">{memberUsers.length}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {memberUsers.map(renderUserButton)}
                        </div>
                      </div>
                    )}
                  </>
                )
              })()}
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

type ProductListProps = {
  products: Product[]
  selectedProductIds: string[]
  onToggle: (product: Product) => void
  onSelectAll: () => void
  onDeselectAll: () => void
  search: string
  onSearchChange: (value: string) => void
  loading?: boolean
}

function ProductList({
  products,
  selectedProductIds,
  onToggle,
  onSelectAll,
  onDeselectAll,
  search,
  onSearchChange,
  loading,
}: ProductListProps) {
  const allSelected = products.length > 0 && selectedProductIds.length === products.length
  const someSelected = selectedProductIds.length > 0 && selectedProductIds.length < products.length

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(price)
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-semibold text-slate-600">Chọn sản phẩm</label>
        <div className="flex items-center gap-1">
          {products.length > 0 && (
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
          placeholder="Tìm theo tên sản phẩm..."
          className="w-full pl-9 pr-3 py-2 text-sm border border-line rounded focus:border-primary focus:outline-none"
        />
      </div>
      <div className="border border-line rounded max-h-[400px] overflow-y-auto custom-scrollbar">
        {loading ? (
          <div className="p-4 text-center text-sm text-slate-500">
            <FiLoader className="animate-spin mx-auto mb-2" />
            Đang tải...
          </div>
        ) : products.length === 0 ? (
          <div className="p-4 text-center text-sm text-slate-500">
            {search ? "Không tìm thấy sản phẩm nào" : "Chưa có sản phẩm nào"}
          </div>
        ) : (
          <div className="divide-y divide-line">
            {products.map((product) => {
              const isSelected = selectedProductIds.includes(product.id)
              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => onToggle(product)}
                  className={`w-full p-3 text-left hover:bg-slate-50 transition-colors flex items-center gap-3 ${isSelected ? "bg-primary/5 border-l-2 border-l-primary" : ""
                    }`}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {product.name}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      {product.price !== undefined && (
                        <p className="text-xs text-slate-600 font-medium">
                          {formatPrice(product.price)}
                        </p>
                      )}
                      {product.category && (
                        <>
                          <span className="text-xs text-slate-400">•</span>
                          <p className="text-xs text-slate-500 truncate">
                            {product.category.name}
                          </p>
                        </>
                      )}
                      {product.unit && (
                        <>
                          <span className="text-xs text-slate-400">•</span>
                          <p className="text-xs text-slate-500">{product.unit}</p>
                        </>
                      )}
                    </div>
                    {product.taxName && (
                      <p className="text-xs text-slate-400 mt-0.5 truncate">
                        Thuế: {product.taxName}
                      </p>
                    )}
                  </div>
                  {isSelected && (
                    <div className="shrink-0 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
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

