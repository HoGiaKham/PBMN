'use client'

import Modal from "@/components/ui/Modal"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { getAllPermissions } from "@/features/permission/services/permissionService"
import { Permission } from "@/features/permission/types"
import { deleteRole, getRoles, updateRolePermissions } from "@/features/role/services/roleService"
import { Role } from "@/features/role/types"
import { useMessageToastStore } from "@/stores/useMessageToastStore"
import { RefreshCw, Shield, SquarePlus } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { catchError, finalize, forkJoin, from, of, switchMap, timer } from "rxjs"
import RBACMatrix from "./RBACMatrix"
import RoleModalForm from "./RoleModalForm"
import { error } from "console"

export default function RolesPage() {
	const { setMessage } = useMessageToastStore()
	const { setHeaderSectionPage } = useManagementLayoutState()
	const [roles, setRoles] = useState<Role[]>([])
	const [permissions, setPermissions] = useState<Permission[]>([])
	const [loading, setLoading] = useState(true)
	const [selectedRole, setSelectedRole] = useState<Role | undefined>(undefined)
	const [isModalOpen, setIsModalOpen] = useState(false)
	const [changes, setChanges] = useState<{
		roleId: number
		permissionId: number
		type: 'add' | 'remove'
	}[]>([])

	useEffect(() => {
		setHeaderSectionPage({
			title: 'Quản lý vai trò',
			subTitle: 'Management your roles & permissions',
			icon: <Shield className="text-primary" />,
			actions: [
				{
					label: 'Tải lại',
					onClick: () => { fetchAllData() },
					icon: <RefreshCw size={18} />,
					variant: 'secondary',
					className: 'pl-2 pr-4 flex gap-2 items-center border border-line',
				},
				{
					label: 'Tạo vai trò',
					onClick: handleCreate,
					icon: <SquarePlus size={20} />,
					variant: 'primary',
					className: 'pl-2 pr-4 flex gap-2 items-center',
				},
				{
					label: 'Lưu thay đổi',
					onClick: handleSaveChanges,
					variant: 'primary',
					className: 'px-4',
				},
			],
		})
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [setHeaderSectionPage])

	useEffect(() => {
		fetchAllData()
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [])

	const fetchAllData = useCallback(async () => {
		setLoading(true)

		const permissions$ = from(getAllPermissions()).pipe(
			catchError(() => of([])) // nếu lỗi => trả về mảng rỗng
		)

		const roles$ = from(getRoles()).pipe(
			catchError(() => of([]))
		)

		// Timer đảm bảo ít nhất 1 giây
		const delay$ = timer(1000)

		// Chạy song song 2 call API
		const request$ = forkJoin([permissions$, roles$])

		// Kết hợp: chờ cả API và timer xong
		const combined$ = delay$.pipe(
			switchMap(() => request$),
			finalize(() => setLoading(false))
		)

		const subscription = combined$.subscribe(([permissions, roles]) => {
			setPermissions(permissions)
			setRoles(roles)
		})

		// Cleanup nếu component unmount
		return () => subscription.unsubscribe()
	}, [])

	const handleCreate = () => {
		setSelectedRole(undefined)
		setIsModalOpen(true)
	}

	const handleEdit = (role: Role) => {
		setSelectedRole(role)
		setIsModalOpen(true)
	}

	const handleDelete = async (role: Role) => {
		deleteRole(role.id)
			.then(() => {
				fetchRoles()
			})
			.catch(error => {
				setMessage([
					{ content: 'Không thể xoá vai trò này vì đang được gán cho người dùng.', type: 'error' }
				])
				console.log(error.message)
			})
	}

	const fetchRoles = async () => {
		const response = await getRoles()
		setRoles(response)
	}

	const handleClose = () => {
		setIsModalOpen(false)
		setSelectedRole(undefined)
	}

	const handleSaveChanges = async () => {
		try {
			setLoading(true)
			await updateRolePermissions(changes)
			setChanges([])
			await fetchRoles()
		} catch (error) {
			setMessage([{ content: `${error}`, type: 'error' }])
		} finally {
			setLoading(false)
		}
	}

	const handleChangePermission = (data: { roleId: number, permissionId: number, type: 'add' | 'remove' }[]) => {
		setChanges(prev => {
			const newChanges = [...prev]
			newChanges.push(...data)
			return newChanges
		})
	}

	return (
		<section>
			<div className="p-6">
				<RBACMatrix
					roles={roles}
					setRoles={setRoles}
					permissions={permissions}
					onEdit={handleEdit}
					onDelete={handleDelete}
					onChangesPermission={handleChangePermission}
					loading={loading}
				/>

				<Modal isOpen={isModalOpen} onClose={handleClose}>
					<RoleModalForm
						role={selectedRole}
						onClose={handleClose}
						onSuccess={() => {
							handleClose()
							fetchRoles()
						}}
					/>
				</Modal>
			</div>
		</section>
	)
}

