"use client"

import { useEffect, useState } from "react"
import { createUser, updateUser } from "@/features/user/services/user.service"
import type { User } from "@/features/user/types"
import Button from "@/components/common/button/Button"
import type { Role } from "@/features/role/types"
import { getRoles } from "@/features/role/services/role-service"
import clsx from "clsx"
import { BASE_LABEL_CLASS, BaseTextInput } from "@/components/common/form"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"

type UserModalFormProps = {
  user?: User
  onClose: () => void
  onSuccess: () => void
}

export default function UserModalForm({ user, onClose, onSuccess }: UserModalFormProps) {
  const [username, setUsername] = useState(user?.username || "")
  const [fullName, setFullName] = useState(user?.fullName || "")
  const [password, setPassword] = useState("")
  const [repeatPassword, setRepeatPassword] = useState("")
  const [isActive, setIsActive] = useState(user?.isActive ?? true)

  const [allRoles, setAllRoles] = useState<Role[]>([])
  const [selectedRoles, setSelectedRoles] = useState<string[]>(user?.roles?.map((r) => r.id) || [])

  useEffect(() => {
    const fetchRoles = async () => {
      const roles = await getRoles()
      setAllRoles(roles)
    }
    fetchRoles()
  }, [])

  const handleToggleRole = (roleId: string) => {
    setSelectedRoles((prev) =>
      prev.includes(roleId) ? prev.filter((id) => id !== roleId) : [...prev, roleId],
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!user && password !== repeatPassword) {
      alert("Mật khẩu không khớp")
      return
    }

    try {
      if (user) {
        await updateUser(user.id, {
          fullName,
          isActive,
          roleIds: selectedRoles,
          ...(password && { password, repeatPassword }),
        })
      } else {
        await createUser({
          username,
          fullName,
          password,
          repeatPassword,
          isActive,
          roleIds: selectedRoles,
        })
      }

      onSuccess()
      onClose()
    } catch (error) {
      console.error("User save failed:", error)
      alert("Có lỗi xảy ra khi lưu người dùng")
    }
  }

  return (
    <div className="min-w-[900px] bg-white rounded-md w-full">
      <form onSubmit={handleSubmit} className="">
        <div className="p-4">
          <div className="mb-3">
            <BaseTextInput
              label="Tên đăng nhập"
              value={username}
              onChange={(v: string) => setUsername(v)}
              disabled={!!user}
              required
              className={clsx(
                user
                  ? "bg-gray-100 text-gray-500 cursor-not-allowed opacity-75"
                  : "bg-white text-gray-800",
              )}
            />
          </div>

          <div className="mb-3">
            <BaseTextInput
              label="Họ tên"
              value={fullName}
              onChange={(v: string) => setFullName(v)}
            />
          </div>

          <div className="mb-3">
            <BaseTextInput
              label="Mật khẩu"
              type="password"
              value={password}
              onChange={(v: string) => setPassword(v)}
              placeholder={user ? "Để trống nếu không đổi" : ""}
              required={!user}
            />
          </div>

          <div className="mb-5">
            <BaseTextInput
              label="Xác nhận mật khẩu"
              type="password"
              value={repeatPassword}
              onChange={(v: string) => setRepeatPassword(v)}
              required={!user}
            />
          </div>

          <div className="mb-5 flex items-center gap-3">
            <ToggleSwitch
              id="isActive"
              name="isActive"
              checked={isActive}
              onChange={(val: boolean) => setIsActive(val)}
              label="Đang hoạt động"
            />
          </div>

          <div className="">
            <p className={clsx(BASE_LABEL_CLASS, "mb-2")}>Phân quyền</p>
            <div className="flex flex-wrap gap-2">
              {allRoles.map((role) => {
                const isChecked = selectedRoles.includes(role.id)
                return (
                  <label
                    key={role.id}
                    className={clsx(
                      "flex items-center gap-2 px-3 py-1 rounded border text-[0.8rem] capitalize cursor-pointer transition-all max-w-max",
                      {
                        "bg-primary-bg border-primary text-primary font-semibold": isChecked,
                        "bg-slate-100 border-line text-slate-700 hover:border-slate-400 hover:bg-slate-200":
                          !isChecked,
                      },
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleToggleRole(role.id)}
                      className="hidden"
                    />
                    {role.name}
                  </label>
                )
              })}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-line p-4">
          <Button type="button" variant="secondary" className="px-6" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" className="px-6">
            {user ? "Lưu thay đổi" : "Tạo mới"}
          </Button>
        </div>
      </form>
    </div>
  )
}
