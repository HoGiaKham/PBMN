"use client"

import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import SearchInput from "@/components/common/form/SearchInput"
import Modal from "@/components/common/modal/Modal"
import StatusBadge from "@/components/common/StatusBadge"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { useMessageToastStore } from "@/context/stores/useMessageToastStore"
import { FilterUserRequestDto } from "@/features/user/dto"
import { deleteUser } from "@/features/user/services/user-service"
import { User } from "@/features/user/types/user.type"
import { useUsersQuery } from "@/hooks/queries/useUsersQuery"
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
  const { page, limit, setPage, setLimit } = useTablePagination(1, 20)
  const [userName, setUserName] = useState<string | undefined>(undefined)
  const filter = useMemo(() => ({ page, limit, username: userName }), [page, limit, userName])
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
        <div className="mb-4">
          <SearchInput
            className="w-[400px]"
            placeholder="Tìm kiếm người dùng ..."
            onChange={(value) => setUserName(value)}
            onSubmit={() => {
              refetch()
            }}
            debounceDelay={0}
          />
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
