"use client"

import { useState } from "react"
import { createUserGroup, updateUserGroup } from "@/features/user-group/services/user-group-service"
import type { UserGroup } from "@/features/user-group/types"
import { UserGroupType } from "@/features/user-group/types"
import { GROUP_TYPE_OPTIONS } from "@/features/user-group/utils/user-group-type.utils"
import Button from "@/components/common/button/Button"
import { BASE_LABEL_CLASS, BaseTextInput, BaseTextarea } from "@/components/common/form"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import SelectDropdown from "@/components/common/form/dropdown/SelectDropdown"

type UserGroupModalFormProps = {
  group?: UserGroup
  onClose: () => void
  onSuccess: () => void
}

export default function UserGroupModalForm({ group, onClose, onSuccess }: UserGroupModalFormProps) {
  const [name, setName] = useState(group?.name || "")
  const [description, setDescription] = useState(group?.description || "")
  const [type, setType] = useState<UserGroupType>(group?.type || UserGroupType.OTHER)
  const [isActive, setIsActive] = useState(group?.isActive ?? true)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      if (group) {
        await updateUserGroup(group.id, {
          name,
          description: description || undefined,
          type,
          isActive,
        })
      } else {
        await createUserGroup({
          name,
          description: description || undefined,
          type,
          isActive,
        })
      }

      onSuccess()
      onClose()
    } catch (error) {
      console.error("User group save failed:", error)
      alert("Có lỗi xảy ra khi lưu nhóm")
    }
  }

  return (
    <div className="min-w-[50vw]">
      <form onSubmit={handleSubmit} className="">
        <div className="p-4">
          <div className="mb-3">
            <BaseTextInput
              label="Tên nhóm"
              value={name}
              onChange={(v: string) => setName(v)}
              required
            />
          </div>

          <div className="mb-3">
            <BaseTextarea
              label="Mô tả"
              value={description}
              onChange={(v: string) => setDescription(v)}
              rows={3}
            />
          </div>

          <div className="mb-6">
            <label className={BASE_LABEL_CLASS + " mb-1"}>Loại nhóm</label>
            <SelectDropdown
              label="Loại nhóm"
              value={type}
              onChange={(v: UserGroupType) => setType(v)}
              options={GROUP_TYPE_OPTIONS}
            />
          </div>

          <div className="mb-3 flex items-center gap-3">
            <ToggleSwitch
              id="isActive"
              name="isActive"
              checked={isActive}
              onChange={(val: boolean) => setIsActive(val)}
              label="Đang hoạt động"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-line p-4">
          <Button type="button" variant="secondary" className="px-6" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" className="px-6">
            {group ? "Lưu thay đổi" : "Tạo mới"}
          </Button>
        </div>
      </form>
    </div>
  )
}
