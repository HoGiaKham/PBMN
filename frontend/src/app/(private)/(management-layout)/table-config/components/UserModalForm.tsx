import { useEffect, useState } from "react"
import { createUser, updateUser } from "@/features/user/services/user-service"
import { User } from "@/features/user/types"
import Button from "@/components/common/button/Button"
import { Role } from "@/features/role/types"
import { getRoles } from "@/features/role/services/role-service"
import clsx from "clsx"

type UserModalFormProps = {
  user?: User
  onClose: () => void
  onSuccess: () => void
}

export default function TableConfigModalForm({ user, onClose, onSuccess }: UserModalFormProps) {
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
        <label className="block mb-4">
          <span className="block font-medium text-[0.95rem] mb-1 leading-normal">
            Tên đăng nhập
          </span>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className={clsx(
              "w-full border border-line px-3 py-2 rounded text-[0.95rem] font-medium transition-all",
              user
                ? "bg-gray-100 text-gray-500 cursor-not-allowed opacity-75"
                : "bg-white text-gray-800",
            )}
            disabled={!!user}
            required
          />
        </label>

        <label className="block mb-4">
          <span className="block font-medium text-[0.95rem] mb-1 leading-normal">Họ tên</span>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full border border-line px-3 py-2 rounded text-[0.95rem] font-medium"
          />
        </label>

        <label className="block mb-4">
          <span className="block font-medium text-[0.95rem] mb-1 leading-normal">Mật khẩu</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-line px-3 py-2 rounded text-[0.95rem] font-medium"
            placeholder={user ? "Để trống nếu không đổi" : ""}
            {...(!user && { required: true })}
          />
        </label>

        <label className="block mb-4">
          <span className="block font-medium text-[0.95rem] mb-1 leading-normal">
            Xác nhận mật khẩu
          </span>
          <input
            type="password"
            value={repeatPassword}
            onChange={(e) => setRepeatPassword(e.target.value)}
            className="w-full border border-line px-3 py-2 rounded text-[0.95rem] font-medium"
            {...(!user && { required: true })}
          />
        </label>

        <label className="flex items-center gap-3 mb-6 cursor-pointer select-none max-w-max">
          <div className="relative">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-10 h-6 bg-gray-300 rounded-full peer-checked:bg-primary transition-colors"></div>
            <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-4 shadow" />
          </div>
          <span className="text-[0.95rem] text-gray-700 font-medium leading-none">
            Đang hoạt động
          </span>
        </label>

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
