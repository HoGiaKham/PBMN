"use client"

import Modal from "@/components/common/modal/Modal"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { useMessageToastStore } from "@/context/stores/useMessageToastStore"
import { getAllPermissions } from "@/features/permission/services/permission-service"
import { Permission } from "@/features/permission/types"
import { deleteRole, getRoles, updateRolePermissions } from "@/features/role/services/role-service"
import { Role } from "@/features/role/types"
import {
  LuCircleFadingPlus as CircleFadingPlus,
  LuRotateCcw as RotateCcw,
  LuShield as Shield,
} from "react-icons/lu"
import { useCallback, useEffect, useState } from "react"
import { catchError, finalize, forkJoin, from, of, switchMap, timer } from "rxjs"
import RBACMatrix from "./components/RBACMatrix"
import RoleModalForm from "./components/RoleModalForm"

export type ChangeType = "add" | "remove"

export type ChangePermission = {
  roleId: number
  permissionId: number
  type: ChangeType
}

export default function RolesPage() {
  const { setMessage } = useMessageToastStore()
  const { setHeaderSectionPage } = useManagementLayoutState()
  const [roles, setRoles] = useState<Role[]>([])
  const [permissions, setPermissions] = useState<Permission[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedRole, setSelectedRole] = useState<Role | undefined>(undefined)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [changes, setChanges] = useState<ChangePermission[]>([])

  useEffect(() => {
    setHeaderSectionPage({
      title: "Quản lý vai trò",
      subTitle: "Quản lý vai trò và quyền hạn của người dùng",
      icon: <Shield className="text-primary" />,
      actions: [
        {
          icon: <RotateCcw size={16} />,
          variant: "outline",
          type: "reset",
          onClick: () => {
            fetchAllData()
          },
        },
        {
          label: "Tạo vai trò mới",
          onClick: handleCreate,
          icon: <CircleFadingPlus size={19} />,
        },
        {
          label: "Lưu thay đổi",
          onClick: handleSaveChanges,
          disabled: !(changes?.length > 0),
          variant: "primary",
        },
      ],
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setHeaderSectionPage, changes])

  useEffect(() => {
    fetchAllData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const fetchAllData = useCallback(async () => {
    setLoading(true)

    const permissions$ = from(getAllPermissions()).pipe(
      catchError(() => of([])), // nếu lỗi => trả về mảng rỗng
    )

    const roles$ = from(getRoles()).pipe(catchError(() => of([])))

    // Timer đảm bảo ít nhất 1 giây
    const delay$ = timer(1000)

    // Chạy song song 2 call API
    const request$ = forkJoin([permissions$, roles$])

    // Kết hợp: chờ cả API và timer xong
    const combined$ = delay$.pipe(
      switchMap(() => request$),
      finalize(() => setLoading(false)),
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
        setMessage([{ content: `[Xóa vai trò] Thành công`, type: "success" }])
        fetchRoles()
      })
      .catch((error) => {
        setMessage([{ content: `[Xóa ${role.name}] ${error}`, type: "error" }])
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
      setMessage([{ content: `[Lưu thay đổi] Thành công`, type: "success" }])
      await fetchRoles()
    } catch (error) {
      setMessage([{ content: `[Lưu thay đổi] ${error}`, type: "error" }])
    } finally {
      setLoading(false)
    }
  }

  const handleChangePermission = (data: ChangePermission[]) => {
    setChanges((prev) => {
      const combined = [...prev, ...data]

      // Dùng Map để chỉ giữ thao tác cuối cùng cho mỗi roleId-permissionId
      const latestChangesMap = new Map<string, ChangePermission>()

      for (const change of combined) {
        const key = `${change.roleId}_${change.permissionId}`
        latestChangesMap.set(key, change) // overwrite thao tác trước đó
      }

      // Convert Map về mảng để setChanges
      return Array.from(latestChangesMap.values())
    })
  }

  return (
    <section>
      <div className="p-content">
        <RBACMatrix
          roles={roles}
          setRoles={setRoles}
          permissions={permissions}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onChangesPermission={handleChangePermission}
          loading={loading}
        />

        <Modal
          isOpen={isModalOpen}
          onClose={handleClose}
          title={selectedRole ? "Chỉnh sửa vai trò" : "Tạo vai trò mới"}
        >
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
