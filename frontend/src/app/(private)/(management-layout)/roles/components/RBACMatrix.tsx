"use client"

import TableLoadingOverlay from "@/components/common/overlay/TableLoadingOverlay"
import SearchInput from "@/components/common/form/SearchInput"
import { Permission } from "@/features/permission/types"
import { Role } from "@/features/role/types"
import { useDelayedLoading } from "@/hooks/useDelayedLoading"
import {
  LuEllipsisVertical as EllipsisVertical,
  LuPencil as Pencil,
  LuTrash as Trash,
} from "react-icons/lu"
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ChangePermission } from "../page"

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
  onChangesPermission: (changes: ChangePermission[]) => void
  loading: boolean
}

export default function RBACMatrix({
  roles,
  permissions,
  setRoles,
  onEdit,
  onDelete,
  onChangesPermission,
  loading,
}: RBACMatrixProps) {
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null)
  const [filterKeyword, setFilterKeyword] = useState("")
  const dropdownRef = useRef<HTMLDivElement>(null)

  const rawGroupedPermissions = useMemo(
    () => buildNestedGroupedPermissions(permissions),
    [permissions],
  )

  const handleFilterPermission = (value: string) => {
    setFilterKeyword(value.trim().toLowerCase())
  }

  const visibleLoading = useDelayedLoading(!!loading)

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

  const toggleDropdown = useCallback((roleId: string) => {
    setOpenDropdownId((prev) => (prev === roleId ? null : roleId))
  }, [])

  const isRoleChecked = (role: Role, permission: Permission) => {
    return !!role.permissions?.some((p) => p.id === permission.id)
  }
  const closeDropdown = useCallback(() => setOpenDropdownId(null), [])

  const filteredGroupedPermissions = useMemo(() => {
    if (!filterKeyword) return rawGroupedPermissions

    // Duyệt toàn bộ group và children để lọc
    return rawGroupedPermissions
      .map((group) => {
        const matchGroup =
          group.item.description?.toLowerCase().includes(filterKeyword) ||
          group.item.action.toLowerCase().includes(filterKeyword)

        const matchedChildren = group.children.filter(
          (child) =>
            child.item.description?.toLowerCase().includes(filterKeyword) ||
            child.item.action.toLowerCase().includes(filterKeyword),
        )

        if (matchGroup || matchedChildren.length > 0) {
          return {
            ...group,
            children: matchedChildren,
          }
        }

        return null
      })
      .filter((group): group is NestedGroupedPermission => group !== null)
  }, [rawGroupedPermissions, filterKeyword])

  const togglePermissionRecursive = (
    role: Role,
    node: NestedGroupedPermission,
    checked: boolean,
  ) => {
    const collectedIds: string[] = []
    const parentIdMap = new Map<string, string>() // con -> cha

    // Đệ quy thu thập toàn bộ id và map quan hệ con - cha
    const walk = (n: NestedGroupedPermission, parent?: NestedGroupedPermission) => {
      collectedIds.push(n.item.id)
      if (parent) {
        parentIdMap.set(n.item.id, parent.item.id)
      }
      n.children.forEach((child) => walk(child, n))
    }
    walk(node)

    setRoles((prevRoles) => {
      return prevRoles.map((prevRole) => {
        if (prevRole.id !== role.id) return prevRole

        const currentIds = new Set(prevRole.permissions?.map((p) => p.id) || [])
        const updatedIds = new Set<string>(currentIds)
        const changes: ChangePermission[] = []

        if (checked) {
          // Thêm tất cả id trong cây + cha của từng con
          collectedIds.forEach((id) => {
            updatedIds.add(id)
            const parentId = parentIdMap.get(id)
            if (parentId) updatedIds.add(parentId)
          })

          const allAdd = Array.from(updatedIds).filter((id) => !currentIds.has(id))
          allAdd.forEach((id) => {
            changes.push({ roleId: role.id, permissionId: id, type: "add" })
          })
        } else {
          // Xoá toàn bộ permission trong cây
          collectedIds.forEach((id) => updatedIds.delete(id))

          // Kiểm tra xem node gốc có nên xoá cha không (dựa trên children của node)
          const childIds = node.children.map((c) => c.item.id)
          const stillHasChild = childIds.some((id) => updatedIds.has(id))

          if (!stillHasChild) {
            updatedIds.delete(node.item.id) // node gốc chính là permission cha
            changes.push({
              roleId: role.id,
              permissionId: node.item.id,
              type: "remove",
            })
          }

          collectedIds.forEach((id) => {
            if (currentIds.has(id)) {
              changes.push({
                roleId: role.id,
                permissionId: id,
                type: "remove",
              })
            }
          })
        }

        const newPermissions = permissions.filter((p) => updatedIds.has(p.id))
        onChangesPermission(changes)

        return { ...prevRole, permissions: newPermissions }
      })
    })
  }

  const togglePermission = (
    role: Role,
    permission: Permission,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const checked = e.target.checked

    const lastDotIndex = permission.action.lastIndexOf(".")
    const parentName = permission.action.slice(0, lastDotIndex)
    const index = permissions.findIndex((p) => p.action === parentName)
    const parentPermission = index !== -1 ? permissions[index] : undefined
    const idsToRemove = parentPermission ? [permission.id, parentPermission.id] : [permission.id]

    setRoles((prevRoles) => {
      return prevRoles.map((prevRole) => {
        if (role.id !== prevRole.id) return prevRole

        if (checked) {
          const basePermissions =
            prevRole.permissions?.filter((p) => !idsToRemove.includes(p.id)) || []
          const additions = parentPermission
            ? [permission, parentPermission]
            : [permission]
          const updatedPermissions = [...basePermissions, ...additions]

          const changePayload: ChangePermission[] = [
            { roleId: role.id, permissionId: permission.id, type: "add" },
          ]
          if (parentPermission) {
            changePayload.push({
              roleId: role.id,
              permissionId: parentPermission.id,
              type: "add",
            })
          }
          onChangesPermission(changePayload)

          return { ...prevRole, permissions: updatedPermissions }
        }

        const updatedPermissions = prevRole.permissions?.filter((p) => p.id !== permission.id) || []
        const siblingPermissions = permissions.filter((p) => {
          const lastDot = p.action.lastIndexOf(".")
          const siblingParent = p.action.slice(0, lastDot)
          return siblingParent === parentName
        })
        const remainingSiblingIds = siblingPermissions
          .map((p) => p.id)
          .filter((id) => updatedPermissions.some((p) => p.id === id))

        if (remainingSiblingIds.length === 0 && parentPermission) {
          const parentPermissionId = parentPermission.id
          const finalPermissions = updatedPermissions.filter((p) => p.id !== parentPermissionId)

          onChangesPermission([
            { roleId: role.id, permissionId: permission.id, type: "remove" },
            {
              roleId: role.id,
              permissionId: parentPermissionId,
              type: "remove",
            },
          ])

          return { ...prevRole, permissions: finalPermissions }
        }

        onChangesPermission([{ roleId: role.id, permissionId: permission.id, type: "remove" }])

        return { ...prevRole, permissions: updatedPermissions }
      })
    })
  }

  return (
    <div className="w-full relative">
      <TableLoadingOverlay show={visibleLoading} />
      <div className="overflow-scroll border border-line bg-white w-full max-w-full max-h-[82vh] rounded-md relative custom-scrollbar">
        <table className="min-w-full border-separate border-spacing-0 table-striped">
          <thead>
            <tr className="min-h-[74px] max-h-[74px]">
              <th className="sticky left-0 top-0 z-30 bg-white border-b border-r border-line px-4 py-3 text-left">
                <SearchInput
                  placeholder="Tìm kiếm quyền truy cập..."
                  className="shadow-none"
                  onChange={handleFilterPermission}
                />
              </th>
              {roles.map((role) => (
                <th
                  key={role.id}
                  className="sticky left-0 top-0 z-20 border-b border-r border-line bg-white pl-4 pr-2 py-3 text-left"
                >
                  <div className="mb-4 w-full flex items-center justify-between gap-6">
                    <p className="leading-none text-sm text-gray-500 font-medium">Role</p>
                    <button type="button" onClick={() => toggleDropdown(role.id)} tabIndex={-1}>
                      <EllipsisVertical size={18} className="text-gray-500 hover:text-black" />
                    </button>
                  </div>
                  <p className="text-[0.85rem] pr-14 w-full leading-none font-semibold text-nowrap">
                    {role.name}
                  </p>
                  {openDropdownId === role.id && (
                    <div
                      ref={dropdownRef}
                      className="absolute right-2 py-1 top-10 bg-white border border-line rounded-md shadow-md z-100 min-w-max"
                    >
                      <button
                        type="button"
                        className="flex items-center gap-3 justify-start w-full pl-3 pr-10 py-2 text-[15px] border-b border-line hover:bg-slate-100"
                        onClick={() => {
                          onEdit(role)
                          closeDropdown()
                        }}
                      >
                        <Pencil size={17} /> Chỉnh sửa
                      </button>
                      <button
                        type="button"
                        className="flex items-center gap-3 justify-start w-full pl-3 pr-10 py-2 text-[15px] hover:bg-slate-100 text-red-500"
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
            {filteredGroupedPermissions.map((group, index) => (
              <React.Fragment key={group.item.action}>
                <tr className="!bg-slate-200">
                  <td className="sticky left-0 z-10 bg-inherit border-b border-r border-line px-4 py-2.5 font-bold tracking-tight text-primary text-[0.85rem]">
                    <span className="inline-block mr-2">{index + 1}.</span>
                    {group.item.description || group.item.action}
                  </td>
                  {roles.map((role) => {
                    const checked = isRoleChecked(role, group.item)
                    return (
                      <td key={role.id} className="px-4 py-3 border-b border-r border-line">
                        <div className="flex justify-center items-center h-full">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              togglePermissionRecursive(role, group, e.target.checked)
                            }
                            className="w-[18px] h-[18px] rounded-df !outline-none accent-primary"
                            tabIndex={-1}
                          />
                        </div>
                      </td>
                    )
                  })}
                </tr>

                {group.children.map((child, childIndex) => (
                  <tr key={child.item.action}>
                    <td className="sticky left-0 z-10 bg-inherit border-b border-r border-line px-4 py-3 pl-9 min-w-[300px] font-semibold tracking-tight text-slate-700 text-[0.85rem]">
                      <span className="inline-block mr-2">
                        {index + 1}.{childIndex + 1}.
                      </span>
                      {child.item.description || child.item.action}
                    </td>
                    {roles.map((role) => {
                      const checked = isRoleChecked(role, child.item)
                      return (
                        <td key={role.id} className="px-4 py-3 border-b border-r border-line">
                          <div className="flex justify-center items-center h-full">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => togglePermission(role, child.item, e)}
                              className="w-[18px] h-[18px] rounded-df !outline-none accent-primary"
                              tabIndex={-1}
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
    const parts = perm.action.split(".")
    const parentAction = parts.slice(0, -1).join(".") // ví dụ 'main.user.create' => 'main.user'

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
    const parentAction = node.item.action.split(".").slice(0, -1).join(".")
    if (!actionMap.has(parentAction)) {
      roots.push(node)
    }
  }

  return roots
}
