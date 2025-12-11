"use client"

import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import SearchInput from "@/components/common/form/SearchInput"
import Modal from "@/components/common/modal/Modal"
import StatusBadge from "@/components/common/StatusBadge"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { useMessageToastStore } from "@/context/stores/useMessageToastStore"
import { GetUserGroupDto } from "@/features/user-group/dto"
import {
  deleteUserGroup,
} from "@/features/user-group/services/user-group-service"
import { UserGroup, UserGroupType } from "@/features/user-group/types"
import { getGroupTypeLabel, getGroupTypeStyle } from "@/features/user-group/utils/user-group-type.utils"
import { useUserGroupsQuery } from "@/hooks/queries/useUserGroupsQuery"
import { useTablePagination } from "@/hooks/useTablePagination"
import { formatDate } from "@/lib/server"
import { useQueryClient } from "@tanstack/react-query"
import { USER_GROUPS_KEY } from "@/lib/constants"
import {
  LuCirclePlus as CirclePlus,
  LuPencilLine as PencilLine,
  LuRotateCcw as RotateCcw,
  LuTrash2 as Trash2,
  LuUsersRound as UsersRound,
  LuUserPlus as UserPlus,
} from "react-icons/lu"
import React, { useCallback, useEffect, useMemo, useState } from "react"
import UserGroupModalForm from "./components/UserGroupModalForm"
import ManageMembersModal from "./components/ManageMembersModal"

export default function UserGroupsPage() {
  const handleCreate = useCallback(() => {
    setSelectedGroup(undefined)
    setIsModalOpen(true)
  }, [])

  const handleUpdate = useCallback((group: UserGroup) => {
    setSelectedGroup(group)
    setIsModalOpen(true)
  }, [])

  const handleDelete = useCallback(
    (group: UserGroup) => {
      deleteUserGroup(group.id)
        .then((res) => {
          if (res.success) {
            queryClient.invalidateQueries({ queryKey: [USER_GROUPS_KEY] })
            refetch()
            setMessage([
              {
                content: `[Xóa nhóm] Nhóm ${group.name} đã bị xóa thành công.`,
                type: "success",
              },
            ])
          } else {
            setMessage([
              {
                content: `[Xóa nhóm] Nhóm ${group.name} đã bị xóa thất bại.`,
                type: "error",
              },
            ])
          }
        })
        .catch((err) => {
          console.log(err)
        })
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const handleManageMembers = useCallback((group: UserGroup) => {
    setSelectedGroupForMembers(group)
    setIsMembersModalOpen(true)
  }, [])

  const handleClose = useCallback(() => {
    setIsModalOpen(false)
    setSelectedGroup(undefined)
  }, [])

  const handleCloseMembers = useCallback(() => {
    setIsMembersModalOpen(false)
    setSelectedGroupForMembers(undefined)
  }, [])

  const { setHeaderSectionPage } = useManagementLayoutState()
  const queryClient = useQueryClient()
  const [selectedGroup, setSelectedGroup] = useState<UserGroup | undefined>(undefined)
  const [selectedGroupForMembers, setSelectedGroupForMembers] = useState<UserGroup | undefined>(
    undefined,
  )
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isMembersModalOpen, setIsMembersModalOpen] = useState(false)
  const { page, limit, setPage, setLimit } = useTablePagination(1, 20)
  const [filter, setFilter] = useState<GetUserGroupDto>({ page, limit, search: undefined })
  const { data, isLoading, refetch, isRefetching } = useUserGroupsQuery(filter)
  const { setMessage } = useMessageToastStore()
  const [searchText, setSearchText] = useState<string | undefined>(undefined)

  useEffect(() => {
    setHeaderSectionPage({
      title: "Quản lý nhóm người dùng",
      subTitle: "Quản lý thông tin và thành viên của các nhóm",
      icon: <UsersRound className="text-primary" />,
      actions: [
        {
          icon: <RotateCcw size={16} />,
          variant: "outline",
          type: "reset",
          onClick: () => {
            refetch()
          },
        },
        {
          label: "Tạo nhóm",
          onClick: handleCreate,
          icon: <CirclePlus size={19} />,
        },
      ],
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setHeaderSectionPage])

  // Import từ utils thống nhất
  const getTypeLabel = getGroupTypeLabel
  const getTypeColorClasses = (type: UserGroupType) => {
    const style = getGroupTypeStyle(type)
    return { bg: style, text: "" }
  }


  return (
    <section>
      <div className="p-content">
        <div className="mb-4">
          <SearchInput
            className="w-[400px]"
            placeholder="Tìm kiếm nhóm người dùng ..."
            onChange={(value) => setSearchText(value)}
            onSubmit={() => {
              setFilter((prev) => ({ ...prev, search: searchText }))
            }}
            debounceDelay={0}
          />
        </div>
        <UserGroupTable
          groups={data?.data || []}
          total={data?.total}
          limit={limit}
          page={page}
          loading={isLoading || isRefetching}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
          onManageMembers={handleManageMembers}
          onChangePage={setPage}
          setLimit={setLimit}
          getTypeLabel={getTypeLabel}
          getTypeColorClasses={getTypeColorClasses}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleClose}
        title={selectedGroup ? "Cập nhật nhóm" : "Thêm nhóm mới"}
      >
        <UserGroupModalForm
          group={selectedGroup}
          onClose={handleClose}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: [USER_GROUPS_KEY] })
            refetch()
          }}
        />
      </Modal>

      <Modal
        isOpen={isMembersModalOpen}
        onClose={handleCloseMembers}
        title={`Quản lý thành viên - ${selectedGroupForMembers?.name || ""}`}
      >
        {selectedGroupForMembers && (
          <ManageMembersModal
            group={selectedGroupForMembers}
            onClose={handleCloseMembers}
            onSuccess={() => {
              queryClient.invalidateQueries({ queryKey: [USER_GROUPS_KEY, selectedGroupForMembers.id, "members"] })
            }}
          />
        )}
      </Modal>
    </section>
  )
}

interface UserGroupTableProps {
  loading: boolean
  groups: UserGroup[]
  total?: number
  page?: number
  limit?: number
  onUpdate: (group: UserGroup) => void
  onDelete: (group: UserGroup) => void
  onManageMembers: (group: UserGroup) => void
  onChangePage: (page: number) => void
  setLimit: (limit: number) => void
  getTypeLabel: (type: UserGroupType) => string
  getTypeColorClasses: (type: UserGroupType) => { bg: string; text: string }
}

const UserGroupTable = React.memo(function UserGroupTable({
  groups,
  total = 0,
  page = 1,
  limit = 10,
  loading,
  onUpdate,
  onDelete,
  onManageMembers,
  onChangePage,
  setLimit,
  getTypeLabel,
  getTypeColorClasses,
}: UserGroupTableProps) {
  const columns: DataColumn<UserGroup>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[150px] text-center",
        render: (_: any, row: UserGroup) => (
          <div className="flex justify-center items-center gap-2">
            <button
              type="button"
              onClick={() => onManageMembers(row)}
              tabIndex={-1}
              className="outline-none group p-2 rounded-full hover:bg-blue-100 transition"
              title="Quản lý thành viên"
            >
              <UserPlus
                size={15}
                className="text-blue-600 group-hover:scale-110 transition-transform"
              />
            </button>
            <button
              type="button"
              onClick={() => onUpdate(row)}
              tabIndex={-1}
              className="outline-none group p-2 rounded-full hover:bg-primary/10 transition"
              title="Chỉnh sửa"
            >
              <PencilLine
                size={15}
                className="text-primary group-hover:scale-110 transition-transform"
              />
            </button>
            <button
              type="button"
              onClick={() => onDelete(row)}
              tabIndex={-1}
              className="outline-none group p-2 rounded-full hover:bg-red-100 transition"
              title="Xoá"
            >
              <Trash2
                size={15}
                className="text-red-600 group-hover:scale-110 transition-transform"
              />
            </button>
          </div>
        ),
      },
      { key: "name", field: "name", label: "Tên nhóm" },
      {
        key: "description",
        field: "description",
        label: "Mô tả",
        render: (value: string | null | undefined) => (
          <div className="max-w-[300px] truncate">{value || "-"}</div>
        ),
      },
      {
        key: "type",
        field: "type",
        label: "Loại nhóm",
        render: (value: UserGroupType) => {
          const colors = getTypeColorClasses(value)
          return (
            <span className={`badge ${colors.bg}`}>
              {getTypeLabel(value)}
            </span>
          )
        },
      },
      {
        key: "isActive",
        field: "isActive",
        label: "Trạng thái",
        render: (value: boolean) => <StatusBadge variant={value ? "active" : "inactive"} />,
      },
      {
        key: "members",
        label: "Số thành viên",
        render: (_: any, row: UserGroup) => (
          <span className="text-sm">{row.members?.length || 0} thành viên</span>
        ),
      },
      {
        key: "createdAt",
        field: "createdAt",
        label: "Ngày tạo",
        render: (_: any, row: UserGroup) => (
          <div>{formatDate(row.createdAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
      {
        key: "updatedAt",
        field: "updatedAt",
        label: "Cập nhật lần cuối",
        render: (_: any, row: UserGroup) => (
          <div>{formatDate(row.updatedAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
    ],
    [onUpdate, onDelete, onManageMembers, getTypeLabel, getTypeColorClasses],
  )

  return (
    <DataTable
      data={groups}
      columns={columns}
      loading={loading}
      page={page}
      limit={limit}
      totalItems={total}
      onPageChange={onChangePage}
      setLimit={setLimit}
    />
  )
})

