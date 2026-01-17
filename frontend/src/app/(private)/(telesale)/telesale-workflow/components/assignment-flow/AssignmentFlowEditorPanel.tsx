"use client"

import Checkbox from "@/components/common/form/Checkbox"
import { showToast } from "@/components/common/ToastMessage"
import { getAllProducts } from "@/features/products/services/product-service"
import type { Product } from "@/features/products/types/product.types"
import {
  createTelesalesFlowAssignment,
  deleteTelesalesFlowAssignment,
  updateTelesalesFlowAssignment,
} from "@/features/telesales/services/telesales-flow-assignment.service"
import { getAllTelesalesTaskStatuses } from "@/features/telesales/services/telesales-task-status.service"
import type {
  AssignmentFlowChannelOption,
  AssignmentFlowUserDto,
  FlowInitialStatusConfig,
  FlowInitialStatusItem,
} from "@/features/telesales/types"
import { getUserGroups } from "@/features/user-group/services/user-group-service"
import { UserGroupType, type UserGroup } from "@/features/user-group/types"
import {
  useAssignableChannelsQuery,
  useResolveTelesalesFlowUsersQuery,
  useTelesalesFlowAssignmentQuery,
} from "@/hooks/queries/useTelesalesFlowAssignmentQuery"
import { TELESALES_TASK_STATUS_KEY } from "@/lib/constants/query-key"
import { queryClientParams } from "@/lib/server"
import type { PaginatedResult } from "@/lib/shared/types"
import { useQuery } from "@tanstack/react-query"
import { useCallback, useEffect, useMemo, useState } from "react"
import { FiAlertTriangle, FiLoader } from "react-icons/fi"
import { LuTrash2 } from "react-icons/lu"
import ChannelList from "./components/ChannelList"
import GroupList from "./components/GroupList"
import InitialStatusConfigItem from "./components/InitialStatusConfigItem"
import ProductList from "./components/ProductList"
import SnapshotTile from "./components/SnapshotTile"
import UsersByGroupList from "./components/UsersByGroupList"
import ManageOrdersUserList from "./components/ManageOrdersUserList"
import { getGroupTypeLabel } from "./utils/group-utils"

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

type UserPermission = {
  userId: string
  canManageOrders?: boolean
}

type FormState = {
  name: string
  description?: string
  sourceCode: string
  isActive: boolean
  channelIds: string[]
  groupIds: string[]
  productIds: string[]
  assignedUserIds: string[]
  userResponsibilities: Map<string, UserResponsibility>
  userPermissions: UserPermission[] // Danh sách permissions của user - tách biệt hoàn toàn
  initialStatusConfig: FlowInitialStatusConfig
}

const initialState: FormState = {
  name: "",
  description: "",
  sourceCode: "",
  isActive: true,
  channelIds: [],
  groupIds: [],
  productIds: [],
  assignedUserIds: [],
  userResponsibilities: new Map(),
  userPermissions: [],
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
  const { data: flowDetail, isFetching: loadingDetail } = useTelesalesFlowAssignmentQuery(flowId)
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
    return channelOptions.filter((opt) => !opt.assignedFlowId || opt.assignedFlowId === flowId)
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

    // Load userPermissions từ manageOrdersUsers - tách biệt hoàn toàn với userResponsibilities
    const userPermissions: UserPermission[] = flowDetail.manageOrdersUsers?.map((u) => ({
      userId: u.userId,
      canManageOrders: true, // Chỉ load users có canManageOrders = true từ API
    })) ?? []

    setFormState({
      name: flowDetail.name,
      description: flowDetail.description,
      sourceCode: flowDetail.sourceCode ?? "",
      isActive: flowDetail.isActive,
      channelIds: channelIds,
      groupIds: flowDetail.groups.map((item) => item.groupId),
      productIds: flowDetail.products?.map((item) => item.productId) ?? [],
      assignedUserIds: activeUserIds, // Dùng activeUserIds thay vì flowDetail.assignedUserIds
      userResponsibilities: userResponsibilitiesMap,
      userPermissions, // Tách biệt hoàn toàn
      initialStatusConfig: flowDetail.initialStatusConfig ?? {},
    })
  }, [flowDetail, isEditMode])

  // Debug: Log formState.channelIds khi render
  useEffect(() => {
    console.log("Render - formState.channelIds:", formState.channelIds)
    console.log(
      "Render - filteredChannelOptions channelIds:",
      filteredChannelOptions.map((c) => c.channelId),
    )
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

  // Handlers cho userPermissions - tách biệt hoàn toàn
  const handleToggleManageOrdersUser = useCallback((userId: string) => {
    setFormState((prev) => {
      const existingIndex = prev.userPermissions.findIndex((p) => p.userId === userId)
      const existing = existingIndex >= 0 ? prev.userPermissions[existingIndex] : null
      const hasPermission = existing?.canManageOrders === true

      if (hasPermission) {
        // Bỏ permission (xóa hoặc set canManageOrders = false)
        const newPermissions = prev.userPermissions.filter((p) => p.userId !== userId)
        return {
          ...prev,
          userPermissions: newPermissions,
        }
      } else {
        // Thêm permission
        const newPermission: UserPermission = {
          userId,
          canManageOrders: true,
        }
        if (existingIndex >= 0) {
          // Update existing
          const newPermissions = [...prev.userPermissions]
          newPermissions[existingIndex] = newPermission
          return {
            ...prev,
            userPermissions: newPermissions,
          }
        } else {
          // Add new
          return {
            ...prev,
            userPermissions: [...prev.userPermissions, newPermission],
          }
        }
      }
    })
  }, [])

  const handleSelectAllManageOrdersUsers = useCallback((userIds: string[]) => {
    setFormState((prev) => {
      const existingUserIds = new Set(prev.userPermissions.map((p) => p.userId))
      const newPermissions: UserPermission[] = userIds
        .filter((id) => !existingUserIds.has(id))
        .map((userId) => ({
          userId,
          canManageOrders: true,
        }))
      return {
        ...prev,
        userPermissions: [...prev.userPermissions, ...newPermissions],
      }
    })
  }, [])

  const handleDeselectAllManageOrdersUsers = useCallback(() => {
    setFormState((prev) => ({
      ...prev,
      userPermissions: prev.userPermissions.filter((p) => p.canManageOrders !== true),
    }))
  }, [])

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
      if (!formState.sourceCode || !formState.sourceCode.trim()) {
        showToast({
          title: "Lỗi xác thực",
          content: "Vui lòng nhập mã nguồn",
          type: "ERROR",
          status: "failed",
        })
        setIsSubmitting(false)
        return
      }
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
        (r) => r.canReceiveTasks || r.canManageTasks,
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
      const userResponsibilities = Array.from(formState.userResponsibilities.entries()).map(
        ([userId, resp]) => ({
          userId,
          canReceiveTasks: resp.canReceiveTasks,
          canManageTasks: resp.canManageTasks,
          isEnabled: resp.isEnabled ?? true, // Giữ nguyên giá trị isEnabled
        }),
      )

      // Tính lại assignedUserIds dựa trên canReceiveTasks hoặc canManageTasks
      const enabledUserIds = userResponsibilities
        .filter((r) => r.canReceiveTasks || r.canManageTasks)
        .map((r) => r.userId)

      const payload = {
        ...formState,
        assignedUserIds: enabledUserIds,
        userResponsibilities,
        userPermissions: formState.userPermissions, // Tách biệt hoàn toàn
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
        {loadingDetail && isEditMode ? (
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
                  onChange={(e) => setFormState((prev) => ({ ...prev, name: e.target.value }))}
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
              <label className="block text-sm font-semibold text-slate-600">
                Mã nguồn
                <input
                  type="text"
                  value={formState.sourceCode}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, sourceCode: e.target.value }))
                  }
                  className="mt-1 w-full border border-line rounded px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
                  placeholder="VD: NPK"
                  required
                  maxLength={100}
                />
                <p className="mt-1 text-xs text-slate-500">
                  Mã nguồn này sẽ tạo thành mã đơn hàng khi có đơn hàng từ nguồn này
                </p>
              </label>
              <label className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-slate-600">
                <Checkbox
                  checked={formState.isActive}
                  onChange={(checked) =>
                    setFormState((prev) => ({
                      ...prev,
                      isActive: checked,
                    }))
                  }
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
                    Quy định trạng thái mặc định khi phân phối dữ liệu mới và cách xử lý khách hàng
                    cũ. Có thể giới hạn phân phối theo loại nhóm.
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
                    onStatusChange={(statusId) =>
                      handleInitialStatusChange(
                        "default",
                        statusId,
                        formState.initialStatusConfig.default?.groupTypes,
                      )
                    }
                    onGroupTypesChange={(groupTypes) =>
                      handleInitialStatusGroupTypesChange("default", groupTypes)
                    }
                  />
                  <InitialStatusConfigItem
                    label="Khách hàng mới"
                    placeholder="Theo cấu hình mặc định"
                    statusId={formState.initialStatusConfig.newCustomer?.statusId ?? null}
                    groupTypes={formState.initialStatusConfig.newCustomer?.groupTypes ?? []}
                    statusOptions={statusSelectOptions}
                    groupTypeOptions={Object.values(UserGroupType)}
                    onStatusChange={(statusId) =>
                      handleInitialStatusChange(
                        "newCustomer",
                        statusId,
                        formState.initialStatusConfig.newCustomer?.groupTypes,
                      )
                    }
                    onGroupTypesChange={(groupTypes) =>
                      handleInitialStatusGroupTypesChange("newCustomer", groupTypes)
                    }
                  />
                  <InitialStatusConfigItem
                    label="Khách hàng cũ"
                    placeholder="Theo cấu hình mặc định"
                    statusId={formState.initialStatusConfig.existingCustomer?.statusId ?? null}
                    groupTypes={formState.initialStatusConfig.existingCustomer?.groupTypes ?? []}
                    statusOptions={statusSelectOptions}
                    groupTypeOptions={Object.values(UserGroupType)}
                    onStatusChange={(statusId) =>
                      handleInitialStatusChange(
                        "existingCustomer",
                        statusId,
                        formState.initialStatusConfig.existingCustomer?.groupTypes,
                      )
                    }
                    onGroupTypesChange={(groupTypes) =>
                      handleInitialStatusGroupTypesChange("existingCustomer", groupTypes)
                    }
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

            {/* Component quản lý danh sách user cho manageOrders - tách biệt hoàn toàn */}
            <section className="bg-blue-50 border border-dashed border-blue-300 rounded">
              <div className="p-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-700">Quản lý đơn hàng</p>
                  <p className="text-xs text-slate-500">
                    Chọn danh sách nhân viên có quyền quản lý đơn hàng (tách biệt hoàn toàn với danh sách thành viên phía trên).
                  </p>
                </div>
              </div>
              <div className="p-3 pt-0">
                <ManageOrdersUserList
                  userPermissions={formState.userPermissions}
                  onToggle={handleToggleManageOrdersUser}
                  onSelectAll={handleSelectAllManageOrdersUsers}
                  onDeselectAll={handleDeselectAllManageOrdersUsers}
                  disabled={isSubmitting || isDeleting}
                />
              </div>
            </section>
          </>
        )}

        <div className="rounded border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800 flex gap-2">
          <FiAlertTriangle className="mt-0.5 shrink-0" size={14} />
          <p>
            Khi lưu cấu hình, các page đã chọn sẽ chỉ phân phối về những thành viên bên dưới. Một
            page chỉ thuộc một cấu hình.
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
                {isDeleting ? <FiLoader className="animate-spin" /> : <LuTrash2 size={16} />}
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
