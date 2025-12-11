"use client"

import Button from "@/components/common/button/Button"
import { BaseTextarea, BaseTextInput } from "@/components/common/form"
import { createRole, updateRole } from "@/features/role/services/role-service"
import type { Role } from "@/features/role/types"
import { useState } from "react"

type RoleModalFormProps = {
  role?: Role
  onClose: () => void
  onSuccess: () => void
}

export default function RoleModalForm({ role, onClose, onSuccess }: RoleModalFormProps) {
  const [name, setName] = useState(role?.name || "")
  const [description, setDescription] = useState(role?.description || "")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (role) {
      await updateRole(role.id, {
        name,
        description,
      })
    } else {
      await createRole({
        name,
        description,
        permissionIds: [],
      })
    }

    onSuccess()
    onClose()
  }

  return (
    <div className="min-w-[600px] bg-white p-4 w-full">
      <form onSubmit={handleSubmit} className="space-y-3">
        <BaseTextInput required label="Vai trò" value={name} onChange={(val) => setName(val)} />

        <BaseTextarea
          label="Mô tả"
          value={description}
          rows={6}
          onChange={(val) => setDescription(val)}
        />

        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" className="px-6" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" className="px-6">
            {role ? "Lưu thay đổi" : "Tạo mới"}
          </Button>
        </div>
      </form>
    </div>
  )
}
