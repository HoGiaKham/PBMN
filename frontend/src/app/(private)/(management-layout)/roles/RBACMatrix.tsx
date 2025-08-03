'use client'

import TableLoadingOverlay from "@/components/overlay/TableLoadingOverlay"
import SearchInput from "@/components/ui/SearchInput"
import { Permission } from "@/features/permission/types"
import { Role } from "@/features/role/types"
import { EllipsisVertical, Pencil, Trash } from "lucide-react"
import React, {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState
} from "react"

type NestedGroupedPermission = {
	item: Permission
	children: NestedGroupedPermission[]
}

interface RBACMatrixProps {
	roles: Role[]
	setRoles: React.Dispatch<React.SetStateAction<Role[]>>
	permissions: Permission[]
	onEdit: (role: Role) => void
	onDelete: (role: Role) => void
	onChangesPermission: (changes: {
		roleId: number
		permissionId: number
		type: 'add' | 'remove'
	}[]) => void,
	loading?: boolean
}

export default function RBACMatrix({
	roles,
	permissions,
	setRoles,
	onEdit,
	onDelete,
	onChangesPermission,
	loading
}: RBACMatrixProps) {
	const [openDropdownId, setOpenDropdownId] = useState<number | null>(null)
	const dropdownRef = useRef<HTMLDivElement>(null)

	const groupedPermissions: NestedGroupedPermission[] = useMemo(
		() => buildNestedGroupedPermissions(permissions),
		[permissions]
	)
	const [visibleLoading, setVisibleLoading] = useState(false)

	useEffect(() => {
		if (loading) {
			setVisibleLoading(true)
		} else {
			const timeout = setTimeout(() => {
				setVisibleLoading(false)
			}, 1000)
			return () => clearTimeout(timeout)
		}
	}, [loading])

	useEffect(() => {
		function handleClickOutside(event: MouseEvent) {
			if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
				event.preventDefault()
				event.stopPropagation()
				closeDropdown()
			}
		}
		document.addEventListener("mousedown", handleClickOutside)
		return () => {
			document.removeEventListener("mousedown", handleClickOutside)
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [])

	const toggleDropdown = useCallback((roleId: number) => {
		setOpenDropdownId((prev) => (prev === roleId ? null : roleId))
	}, [])

	const isRoleChecked = (role: Role, permission: Permission) => {
		return !!role.permissions?.some((p) => p.id === permission.id)
	}
	const closeDropdown = useCallback(() => setOpenDropdownId(null), [])

	const togglePermissionRecursive = (
		roleId: number,
		node: NestedGroupedPermission,
		checked: boolean
	) => {
		// setChanges(prev => {
		// 	const newChanges = [...prev]
		// 	const updateChange = (permissionId: number, type: 'add' | 'remove') => {
		// 		newChanges.push({ roleId, permissionId, type })
		// 	}
		// 	const walk = (n: NestedGroupedPermission) => {
		// 		updateChange(n.item.id, checked ? 'add' : 'remove')
		// 		n.children.forEach(walk)
		// 	}
		// 	walk(node)
		// 	return newChanges
		// })

		setRoles(prevRoles =>
			prevRoles.map(role => {
				if (role.id !== roleId) return role

				const newPermissions = new Set(role.permissions?.map(p => p.id) || [])

				const walk = (n: NestedGroupedPermission) => {
					if (checked) {
						newPermissions.add(n.item.id)
					} else {
						newPermissions.delete(n.item.id)
					}
					n.children.forEach(walk)
				}
				walk(node)

				const updatedPermissions = permissions.filter(p => newPermissions.has(p.id))
				return { ...role, permissions: updatedPermissions }
			})
		)
	}

	const togglePermission = (
		role: Role,
		permission: Permission,
		e: React.ChangeEvent<HTMLInputElement>
	) => {
		const checked = e.target.checked

		const lastDotIndex = permission.action.lastIndexOf('.')
		const parentName = permission.action.slice(0, lastDotIndex)
		const index = permissions.findIndex(p => p.action === parentName)
		const idsToRemove = [permission.id, permissions[index].id]

		setRoles(prevRoles => {
			return prevRoles.map(prevRole => {
				if (role.id !== prevRole.id) return prevRole

				if (checked) {
					const updatedPermissions = [
						...(prevRole.permissions?.filter(p => !idsToRemove.includes(p.id)) || []),
						permission,
						permissions[index],
					]

					onChangesPermission(updatedPermissions.map(p => ({ roleId: role.id, permissionId: p.id, type: checked ? 'add' : 'remove' })))

					return { ...role, permissions: updatedPermissions }
				}

				return { ...role, permissions: prevRole.permissions?.filter(prevPermission => prevPermission.id !== permission.id) }
			})
		})
	}

	return (
		<div className="w-full relative">
			<TableLoadingOverlay show={visibleLoading} />
			<div className="overflow-auto border border-line bg-white w-full max-w-full max-h-[700px] rounded-md relative custom-scrollbar">
				<table className="min-w-full border-separate border-spacing-0 table-striped">
					<thead>
						<tr className="min-h-[74px] max-h-[74px]">
							<th className="sticky left-0 top-0 z-30 bg-white border-b border-r border-line px-4 py-3 text-left">
								<SearchInput placeholder="Tìm kiếm quyền truy cập" className="shadow-none" />
							</th>
							{roles.map(role => (
								<th key={role.id} className="sticky left-0 top-0 z-20 border-b border-r last:border-r-0 border-line bg-white pl-4 pr-2 py-3 text-left">
									<div className="mb-4 w-full flex items-center justify-between gap-6">
										<p className="leading-none text-sm text-gray-500 font-medium">Role</p>
										<button type="button" onClick={() => toggleDropdown(role.id)}>
											<EllipsisVertical size={18} className="text-gray-500 hover:text-black" />
										</button>
									</div>
									<p className="text-[0.95rem]  w-full leading-none font-semibold text-nowrap">
										{role.name} 
									</p>
									{openDropdownId === role.id && (
										<div
											ref={dropdownRef}
											className="absolute right-2 py-1 top-10 bg-white border border-line rounded-md shadow-md z-100 min-w-max"
										>
											<button
												type="button"
												className="flex items-center gap-3 justify-start w-full pl-3 pr-10 py-2 text-[15px] border-b border-line hover:bg-gray-100"
												onClick={() => {
													onEdit(role)
													closeDropdown()
												}}
											>
												<Pencil size={17} /> Chỉnh sửa
											</button>
											<button
												type="button"
												className="flex items-center gap-3 justify-start w-full pl-3 pr-10 py-2 text-[15px] hover:bg-gray-100 text-red-500"
												onClick={() => {
													onDelete(role)
													closeDropdown()
												}}
											>
												<Trash size={17} /> Xóa
											</button>
										</div>
									)}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{groupedPermissions.map((group, index) => (
							<React.Fragment key={group.item.action}>
								<tr className="!bg-primary-bg">
									<td className="sticky left-0 z-10 bg-inherit border-b border-r border-line px-4 py-2.5 font-bold text-primary text-[0.94rem]">
										<span className="inline-block mr-2">{index + 1}.</span>
										{group.item.description || group.item.action}
									</td>
									{roles.map((role) => {
										const checked = isRoleChecked(role, group.item)
										return (
											<td key={role.id} className="px-4 py-3 border-b border-r last:border-r-0 border-line">
												<div className="flex justify-center items-center h-full">
													<input
														type="checkbox"
														checked={checked}
														onChange={(e) => togglePermissionRecursive(role.id, group, e.target.checked)}
														className="w-[18px] h-[18px] rounded-df !outline-none"
													/>
												</div>
											</td>
										)
									})}
								</tr>

								{group.children.map((child, childIndex) => (
									<tr key={child.item.action}>
										<td className="sticky left-0 z-10 bg-inherit border-b border-r border-line px-4 py-3 pl-9 min-w-[300px] font-semibold text-[0.94rem]">
											<span className="inline-block mr-2">{index + 1}.{childIndex + 1}.</span>
											{child.item.description || child.item.action}
										</td>
										{roles.map((role) => {
											const checked = isRoleChecked(role, child.item)
											return (
												<td key={role.id} className="px-4 py-3 border-b border-r last:border-r-0 border-line">
													<div className="flex justify-center items-center h-full">
														<input
															type="checkbox"
															checked={checked}
															onChange={(e) => togglePermission(role, child.item, e)}
															className="w-[18px] h-[18px] rounded-df !outline-none"
														/>
													</div>
												</td>
											)
										})}
									</tr>
								))}
							</React.Fragment>
						))}

					</tbody>
				</table>
			</div>
		</div>
	)
}

function buildNestedGroupedPermissions(permissions: Permission[]): NestedGroupedPermission[] {
	const actionMap = new Map<string, Permission>()
	const parentMap = new Map<string, NestedGroupedPermission>()

	// Bước 1: map từng permission vào theo action
	for (const perm of permissions) {
		actionMap.set(perm.action, perm)
	}

	// Bước 2: tạo từng node và xếp vào parent phù hợp
	for (const perm of permissions) {
		const parts = perm.action.split('.')
		const parentAction = parts.slice(0, -1).join('.') // ví dụ 'main.user.create' => 'main.user'

		const node: NestedGroupedPermission = { item: perm, children: [] }

		if (actionMap.has(parentAction)) {
			// Nếu có parent, thêm vào children của parent
			const parentNode = parentMap.get(parentAction)
			if (parentNode) {
				parentNode.children.push(node)
			} else {
				// nếu chưa khởi tạo parent, tạo mới
				const parentPerm = actionMap.get(parentAction)!
				const newParentNode: NestedGroupedPermission = {
					item: parentPerm,
					children: [node],
				}
				parentMap.set(parentAction, newParentNode)
			}
		} else {
			// là node gốc
			if (!parentMap.has(perm.action)) {
				parentMap.set(perm.action, node)
			}
		}
	}

	// Bước 3: trả ra các node gốc (không có parent)
	const roots: NestedGroupedPermission[] = []

	for (const node of parentMap.values()) {
		const parentAction = node.item.action.split('.').slice(0, -1).join('.')
		if (!actionMap.has(parentAction)) {
			roots.push(node)
		}
	}

	return roots
}
