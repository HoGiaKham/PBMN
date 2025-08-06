'use client'

import Button from '@/components/ui/Button'
import { createRole, updateRole } from '@/features/role/services/role-service'
import { Role } from '@/features/role/types'
import { useState } from 'react'

type RoleModalFormProps = {
  role?: Role
  onClose: () => void
  onSuccess: () => void
}

export default function RoleModalForm({ role, onClose, onSuccess }: RoleModalFormProps) {
  const [name, setName] = useState(role?.name || '')
  const [description, setDescription] = useState(role?.description || '')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (role) {
      await updateRole(role.id, {
        name,
        description
      })
    } else {
      await createRole({
        name,
        description,
        permissionIds: []
      })
    }

    onSuccess()
    onClose()
  }


  return (
    <div className="min-w-[600px] bg-white p-6 rounded-md shadow-md w-full">
      <h2 className="text-xl font-semibold mb-4">
        {role ? 'Chỉnh sửa vai trò' : 'Tạo vai trò mới'}
      </h2>
      <form onSubmit={handleSubmit}>
        <label className="block mb-4">
          <span className="block font-medium mb-1">Vai trò</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border border-line px-3 py-2 rounded"
            required
          />
        </label>

        <label className="block mb-4">
          <span className="block font-medium mb-1">Mô tả</span>
          <textarea
            rows={6}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full border border-line px-3 py-2 rounded"
          />
        </label>

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant='secondary'
            className='px-6'
            onClick={onClose}
          >
            Hủy
          </Button>
          <Button type="submit" className='px-6'>
            {role ? 'Lưu thay đổi' : 'Tạo mới'}
          </Button>
        </div>
      </form>
    </div>
  )
}
