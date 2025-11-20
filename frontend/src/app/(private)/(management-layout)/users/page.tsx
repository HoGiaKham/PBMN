"use client"

import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import SearchInput from "@/components/common/form/SearchInput"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import Modal from "@/components/common/modal/Modal"
import StatusBadge from "@/components/common/StatusBadge"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { useMessageToastStore } from "@/context/stores/useMessageToastStore"
import { deleteUser } from "@/features/user/services/user-service"
import { User } from "@/features/user/types/user.type"
import { useUsersQuery } from "@/hooks/queries/useUsersQuery"
import { useRolesQuery } from "@/hooks/queries/useRolesQuery"
import { useUserGroupsQuery } from "@/hooks/queries/useUserGroupsQuery"
import { useTablePagination } from "@/hooks/useTablePagination"
import { formatDate } from "@/lib/server"
import {
  LuCirclePlus as CirclePlus,
  LuPencilLine as PencilLine,
  LuRotateCcw as RotateCcw,
  LuTrash2 as Trash2,
  LuUsersRound as UsersRound,
} from "react-icons/lu"
import React, { useCallback, useEffect, useMemo, useState } from "react"
import UserModalForm from "./components/UserModalForm"

export default function UsersPage() {
  const handleCreate = useCallback(() => {
    setSelectedUser(undefined)
    setIsModalOpen(true)
  }, [])

  const handleUpdate = useCallback((user: User) => {
    setSelectedUser(user)
    setIsModalOpen(true)
  }, [])

  const handleDelete = useCallback((user: User) => {
    deleteUser(user.id)
      .then((res) => {
        if (res.success) {
          refetch()
          setMessage([
            {
              content: `[Xóa người dùng] Người dùng ${user.fullName} đã bị xóa thành công.`,
              type: "success",
            },
          ])
        } else {
          setMessage([
            {
              content: `[Xóa người dùng] Người dùng ${user.fullName} đã bị xóa thất bại.`,
              type: "error",
            },
          ])
        }
      })
      .catch((err) => {
        console.log(err)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleClose = useCallback(() => {
    setIsModalOpen(false)
    setSelectedUser(undefined)
  }, [])

  const { setHeaderSectionPage } = useManagementLayoutState()
  const [selectedUser, setSelectedUser] = useState<User | undefined>(undefined)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const { page, limit, setPage, setLimit } = useTablePagination(1, 100)
  const [userName, setUserName] = useState<string | undefined>(undefined)
  const [isActiveFilter, setIsActiveFilter] = useState<boolean | null>(null)
  const [roleIdFilter, setRoleIdFilter] = useState<string | null>(null)
  const [groupIdFilter, setGroupIdFilter] = useState<string | null>(null)

  // Load roles và groups cho dropdown
  const { data: rolesData } = useRolesQuery()
  const { data: groupsData } = useUserGroupsQuery({ page: 1, limit: 1000 })

  const filter = useMemo(
    () => ({
      page,
      limit,
      username: userName,
      includeGroups: true,
      isActive: isActiveFilter !== null ? isActiveFilter : undefined,
      roleId: roleIdFilter || undefined,
      groupId: groupIdFilter || undefined,
    }),
    [page, limit, userName, isActiveFilter, roleIdFilter, groupIdFilter],
  )
  const { data, isLoading, refetch, isRefetching } = useUsersQuery(filter)
  const { setMessage } = useMessageToastStore()

  useEffect(() => {
    setHeaderSectionPage({
      title: "Quản lý người dùng",
      subTitle: "Quản lý thông tin và quyền của người dùng",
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
          label: "Tạo người dùng",
          onClick: handleCreate,
          icon: <CirclePlus size={19} />,
        },
      ],
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setHeaderSectionPage])

  return (
    <section>
      <div className="p-content">
        <div className="mb-4 bg-white rounded-md border border-line p-3">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[300px]">
              <label className="block text-[0.75rem] font-medium text-slate-700 mb-1.5">
                Tìm kiếm
              </label>
              <SearchInput
                className="w-full"
                placeholder="Tìm kiếm theo tên đăng nhập, họ tên..."
                onChange={(value) => setUserName(value)}
                onSubmit={() => {
                  refetch()
                }}
                debounceDelay={300}
              />
            </div>
            <div className="w-[180px]">
              <label className="block text-[0.75rem] font-medium text-slate-700 mb-1.5">
                Trạng thái
              </label>
              <DefaultSelectDropdown<{ value: boolean; label: string }>
                options={[
                  { value: true, label: "Đang hoạt động" },
                  { value: false, label: "Không hoạt động" },
                ]}
                value={isActiveFilter}
                onChange={(opt) => {
                  setIsActiveFilter(opt?.value ?? null)
                  setPage(1)
                }}
                getValue={(opt) => opt.value}
                getLabel={(opt) => opt.label}
                placeholder="Tất cả trạng thái"
                allowClear
                clearLabel="Tất cả"
                className="w-full"
              />
            </div>
            <div className="w-[250px]">
              <label className="block text-[0.75rem] font-medium text-slate-700 mb-1.5">
                Vai trò
              </label>
              <DefaultSelectDropdown<{ id: string; name: string }>
                options={rolesData || []}
                value={roleIdFilter}
                onChange={(opt) => {
                  setRoleIdFilter(opt?.id ?? null)
                  setPage(1)
                }}
                getValue={(opt) => opt.id}
                getLabel={(opt) => opt.name}
                placeholder="Tất cả vai trò"
                allowClear
                clearLabel="Tất cả"
                className="w-full"
              />
            </div>
            <div className="w-[250px]">
              <label className="block text-[0.75rem] font-medium text-slate-700 mb-1.5">
                Nhóm
              </label>
              <DefaultSelectDropdown<{ id: string; name: string }>
                options={groupsData?.data || []}
                value={groupIdFilter}
                onChange={(opt) => {
                  setGroupIdFilter(opt?.id ?? null)
                  setPage(1)
                }}
                getValue={(opt) => opt.id}
                getLabel={(opt) => opt.name}
                placeholder="Tất cả nhóm"
                allowClear
                clearLabel="Tất cả"
                className="w-full"
              />
            </div>
          </div>
        </div>
        <UserTable
          users={data?.data || []}
          total={data?.total}
          limit={limit}
          page={page}
          loading={isLoading || isRefetching}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
          onChangePage={setPage}
          setLimit={setLimit}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleClose}
        title={selectedUser ? "Cập nhật người dùng" : "Thêm người dùng mới"}
      >
        <UserModalForm user={selectedUser} onClose={handleClose} onSuccess={() => refetch()} />
      </Modal>
    </section>
  )
}

interface UserTableProps {
  loading: boolean
  users: User[]
  total?: number
  page?: number
  limit?: number
  onUpdate: (user: User) => void
  onDelete: (user: User) => void
  onChangePage: (page: number) => void
  setLimit: (limit: number) => void
}

const UserTable = React.memo(function UserTable({
  users,
  total = 0,
  page = 1,
  limit = 20,
  loading,
  onUpdate,
  onDelete,
  onChangePage,
  setLimit,
}: UserTableProps) {
  const columns: DataColumn<User>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[110px] text-center",
        render: (_: any, row: User) => (
          <div className="flex justify-center items-center gap-2">
            <button
              onClick={() => onUpdate(row)}
              tabIndex={-1}
              className="group p-2 rounded-full hover:bg-primary/10 transition"
              title="Chỉnh sửa"
            >
              <PencilLine
                size={15}
                className="text-primary group-hover:scale-110 transition-transform"
              />
            </button>
            <button
              onClick={() => onDelete(row)}
              tabIndex={-1}
              className="group p-2 rounded-full hover:bg-red-100 transition"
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
      {
        key: "username",
        field: "username",
        label: "Tên đăng nhập",
        className: "w-[180px]",
      },
      {
        key: "fullName",
        field: "fullName",
        label: "Họ và tên",
        className: "w-[280px]",
      },
      {
        key: "isActive",
        field: "isActive",
        label: "Trạng thái",
        className: "w-[180px]",
        render: (value: boolean) => <StatusBadge variant={value ? "active" : "inactive"} />,
      },
      {
        key: "roles",
        label: "Vai trò",
        className: "min-w-[200px]",
        render: (_: any, row: User) => (
          <div className="flex flex-wrap gap-1">
            {row.roles && row.roles.length > 0 ? (
              row.roles.map((role) => (
                <span
                  key={role.id}
                  className="leading-normal px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[0.775rem] font-medium border border-line"
                >
                  {role.name}
                </span>
              ))
            ) : (
              <span className="text-gray-400 italic font-medium">Không có</span>
            )}
          </div>
        ),
      },
      {
        key: "groups",
        label: "Nhóm",
        className: "min-w-[200px]",
        render: (_: any, row: User) => (
          <div className="flex flex-wrap gap-1">
            {row.groups && row.groups.length > 0 ? (
              row.groups.map((group) => (
                <span
                  key={group.id}
                  className="leading-normal px-2 py-0.5 rounded bg-blue-100 text-blue-700 text-[0.75rem] font-semibol border border-blue-200"
                >
                  {group.name}
                </span>
              ))
            ) : (
              <span className="text-gray-400 italic font-medium">Không có</span>
            )}
          </div>
        ),
      },
      {
        key: "createdAt",
        field: "createdAt",
        label: "Ngày tạo",
        className: "w-[160px]",
        render: (_: any, row: User) => <div>{formatDate(row.createdAt, "HH:mm dd/MM/yyyy")}</div>,
      },
      {
        key: "updatedAt",
        field: "updatedAt",
        label: "Cập nhật lần cuối",
        className: "w-[180px]",
        render: (_: any, row: User) => <div>{formatDate(row.updatedAt, "HH:mm dd/MM/yyyy")}</div>,
      },
    ],
    [onUpdate, onDelete],
  )

  return (
    <DataTable
      data={users}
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
