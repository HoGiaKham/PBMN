'use client'

import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import Modal from "@/components/ui/Modal"
import SearchInput from "@/components/ui/SearchInput"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { getUsers, } from "@/features/user/services/userService"
import { User } from "@/features/user/types/user"
import { useFetchList } from "@/hooks/useFetchList"
import { formatDate } from "@/lib"
import { PencilLine, SquarePlus, Trash2, UsersRound } from "lucide-react"
import React, { useCallback, useEffect, useMemo, useState } from "react"
import UserModalForm from "./UserModalForm"
import StatusBadge from "@/components/ui/StatusBadge"

export default function UsersPage() {
	const handleSearch = useCallback(async (): Promise<User[]> => {
		const response = await getUsers({ page: 1, limit: 10 })
		return response.data
	}, [])

	const handleCreate = useCallback(() => {
		setSelectedUser(undefined)
		setIsModalOpen(true)
	}, [])

	const handleUpdate = useCallback((user: User) => {
		setSelectedUser(user)
		setIsModalOpen(true)
	}, [])

	const handleDelete = useCallback((user: User) => {
		setSelectedUser(user)
		setIsModalOpen(true)
	}, [])

	const handleClose = useCallback(() => {
		setIsModalOpen(false)
		setSelectedUser(undefined)
		fetchUser();
	}, [])

	const { setHeaderSectionPage } = useManagementLayoutState()
	const [selectedUser, setSelectedUser] = useState<User | undefined>(undefined)
	const [isModalOpen, setIsModalOpen] = useState(false)
	const { data: users, loading: loadingUsers, refetch: fetchUser } = useFetchList<User>(handleSearch)

	useEffect(() => {
		setHeaderSectionPage({
			title: 'Quản lý người dùng',
			subTitle: 'Management your users',
			icon: <UsersRound className="text-primary" />,
			actions: [
				{
					label: 'Tạo người dùng',
					onClick: handleCreate,
					icon: <SquarePlus />,
					className: 'pl-2 pr-4 flex gap-2 items-center',
				},
			],
		})
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [setHeaderSectionPage])

	return (
		<section>
			<div className="p-6">
				<div className="mb-4">
					<SearchInput className="w-[400px]" onSubmit={(value) => {
						fetchUser()
					}} />
				</div>
				<UserTable
					users={users}
					loading={loadingUsers}
					onUpdate={handleUpdate}
					onDelete={handleDelete}
				/>
			</div>

			<Modal isOpen={isModalOpen} onClose={handleClose}>
				<UserModalForm
					user={selectedUser}
					onClose={handleClose}
					onSuccess={() => {
						handleClose()
					}}
				/>
			</Modal>
		</section>
	)
}

interface UserTableProps {
	loading: boolean
	users: User[],
	onUpdate: (user: User) => void,
	onDelete: (user: User) => void,
}

const UserTable = React.memo(function UserTable({
	users,
	onUpdate,
	onDelete,
	loading
}: UserTableProps) {

	const columns: DataColumn<User>[] = useMemo(() => [
		{ key: 'username', field: 'username', label: 'Tên đăng nhập' },
		{ key: 'fullName', field: 'fullName', label: 'Họ và tên' },

		{
			key: 'isActive',
			field: 'isActive',
			label: 'Trạng thái',
			render: (value: boolean) => (
				<StatusBadge variant={value ? 'active' : 'inactive'} />
			),
		},

		{
			key: 'roles',
			label: 'Vai trò',
			render: (_: any, row: User) => (
				<div className="flex flex-wrap gap-1">
					{row.roles && row.roles.length > 0 ? (
						row.roles.map(role => (
							<span
								key={role.id}
								className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 text-sm font-medium border border-line"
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
			key: 'createdAt',
			field: 'createdAt',
			label: 'Ngày tạo',
			render: (_: any, row: User) => (
				<div>{formatDate(row.createdAt, 'HH:mm dd/MM/yyyy')}</div>
			),
		},

		{
			key: 'updatedAt',
			field: 'updatedAt',
			label: 'Cập nhật lần cuối',
			render: (_: any, row: User) => (
				<div className="text-gray-700">{formatDate(row.updatedAt, 'HH:mm dd/MM/yyyy')}</div>
			),
		},

		{
			key: 'action',
			label: 'Hành động',
			render: (_: any, row: User) => (
				<div className="flex items-center gap-2">
					<button
						onClick={() => onUpdate(row)}
						className="group p-1.5 rounded-full hover:bg-primary/10 transition"
						title="Chỉnh sửa"
					>
						<PencilLine className="w-[18px] h-[18px] text-primary group-hover:scale-110 transition-transform" />
					</button>
					<button
						onClick={() => onDelete(row)}
						className="group p-1.5 rounded-full hover:bg-red-100 transition"
						title="Xoá"
					>
						<Trash2 className="w-[18px] h-[18px] text-red-600 group-hover:scale-110 transition-transform" />
					</button>
				</div>
			),
		},
	], [onUpdate, onDelete])

	return <DataTable data={users} columns={columns} loading={loading} />
})

