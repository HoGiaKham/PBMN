"use client"

import { useEffect, useState } from "react"
import { createUser, updateUser } from "@/features/user/services/user-service"
import { User } from "@/features/user/types"
import Button from "@/components/common/button/Button"
import { Role } from "@/features/role/types"
import { getRoles } from "@/features/role/services/role-service"
import clsx from "clsx"
import { BaseTextInput } from "@/components/common/form"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"

type PageWelcomeMessageModalFormProps = {
  user?: User
  onClose: () => void
  onSuccess: () => void
}

export default function PageWelcomeMessageModalForm({
  user,
  onClose,
  onSuccess,
}: PageWelcomeMessageModalFormProps) {
  const [username, setUsername] = useState(user?.username || "")
  const [fullName, setFullName] = useState(user?.fullName || "")
  const [password, setPassword] = useState("")
  const [repeatPassword, setRepeatPassword] = useState("")
  const [isActive, setIsActive] = useState(user?.isActive ?? true)

  const [allRoles, setAllRoles] = useState<Role[]>([])
  const [selectedRoles, setSelectedRoles] = useState<number[]>(user?.roles?.map((r) => r.id) || [])

  useEffect(() => {
    const fetchRoles = async () => {
      const roles = await getRoles()
      setAllRoles(roles)
    }
    fetchRoles()
  }, [])

  const handleToggleRole = (roleId: number) => {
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
    <div className="min-w-[900px] bg-white p-6 rounded-md shadow-md w-full">
      <h2 className="text-xl font-semibold mb-4">
        {user ? "Cập nhật người dùng" : "Thêm người dùng mới"}
      </h2>
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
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

        <div className="mb-4">
          <BaseTextInput label="Họ tên" value={fullName} onChange={(v: string) => setFullName(v)} />
        </div>

        <div className="mb-4">
          <BaseTextInput
            label="Mật khẩu"
            type="password"
            value={password}
            onChange={(v: string) => setPassword(v)}
            placeholder={user ? "Để trống nếu không đổi" : ""}
            required={!user}
          />
        </div>

        <div className="mb-4">
          <BaseTextInput
            label="Xác nhận mật khẩu"
            type="password"
            value={repeatPassword}
            onChange={(v: string) => setRepeatPassword(v)}
            required={!user}
          />
        </div>

        <div className="mb-6 flex items-center gap-3">
          <ToggleSwitch
            id="isActive"
            name="isActive"
            checked={isActive}
            onChange={(val: boolean) => setIsActive(val)}
            label="Đang hoạt động"
          />
        </div>

        <div className="mb-4">
          <span className="block font-medium text-[0.95rem] mb-2 leading-normal">Phân quyền</span>
          <div className="flex flex-wrap gap-2">
            {allRoles.map((role) => {
              const isChecked = selectedRoles.includes(role.id)
              return (
                <label
                  key={role.id}
                  className={clsx(
                    "flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm cursor-pointer transition-all",
                    {
                      "bg-primary/10 border-primary text-primary font-semibold": isChecked,
                      "bg-gray-50 border-gray-300 text-gray-600 hover:border-gray-400 hover:bg-gray-100 font-medium":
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

        <div className="flex justify-end gap-3">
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
