"use client"

import React, { useState, useMemo } from "react"
import { createTelesalesTask } from "@/features/telesales/services/telesales-task.service"
import { TelesalesUserSettings } from "@/features/telesales/types"
import { showToast } from "@/components/common/ToastMessage"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import Modal from "@/components/common/modal/Modal"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import { LuLoader } from "react-icons/lu"

interface CreateTaskModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
  userSettings?: TelesalesUserSettings
}

interface Option {
  label: string
  value: string
}

export default function CreateTaskModal({
  isOpen,
  onClose,
  onSuccess,
  userSettings,
}: CreateTaskModalProps) {
  const { currentUser } = useAuthStore()
  const currentUserId = currentUser?.id

  const [customerName, setCustomerName] = useState("")
  const [phone, setPhone] = useState("")
  const [assignedUserId, setAssignedUserId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Lấy danh sách users từ groups mà user hiện tại thuộc về
  const assignableUsers = useMemo(() => {
    if (!userSettings?.groups || !currentUserId) {
      return []
    }

    // Tìm groups mà user hiện tại thuộc về
    const userGroups = userSettings.groups.filter((group) =>
      group.users.some((user) => user.userId === currentUserId)
    )

    if (userGroups.length === 0) {
      return []
    }

    // Lấy tất cả users từ các groups đó
    const userMap = new Map<string, Option>()
    userGroups.forEach((group) => {
      group.users.forEach((user) => {
        if (!userMap.has(user.userId)) {
          userMap.set(user.userId, {
            label: user.fullName || user.username || "Không có tên",
            value: user.userId,
          })
        }
      })
    })

    return Array.from(userMap.values())
  }, [userSettings?.groups, currentUserId])

  // Nếu không có group, chỉ có thể assign cho chính mình
  const canAssignToOthers = assignableUsers.length > 0

  // Set default assignedUserId
  React.useEffect(() => {
    if (isOpen) {
      if (canAssignToOthers && assignableUsers.length > 0) {
        // Nếu có group, mặc định là user hiện tại hoặc user đầu tiên
        setAssignedUserId(
          assignableUsers.find((u) => u.value === currentUserId)?.value ||
            assignableUsers[0]?.value ||
            null
        )
      } else {
        // Nếu không có group, chỉ có thể assign cho chính mình
        setAssignedUserId(currentUserId || null)
      }
    }
  }, [isOpen, canAssignToOthers, assignableUsers, currentUserId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!phone.trim()) {
      showToast({
        type: "ERROR",
        status: "failed",
        title: "Vui lòng nhập số điện thoại",
      })
      return
    }

    if (!assignedUserId) {
      showToast({
        type: "ERROR",
        status: "failed",
        title: "Vui lòng chọn người đảm nhận",
      })
      return
    }

    setSubmitting(true)
    try {
      // Tìm groupId từ assignedUserId
      let groupUserId: string | undefined
      if (userSettings?.groups) {
        for (const group of userSettings.groups) {
          if (group.users.some((user) => user.userId === assignedUserId)) {
            groupUserId = group.groupId
            break
          }
        }
      }

      await createTelesalesTask({
        phone: phone.trim(),
        customerName: customerName.trim() || undefined,
        assignedUserId,
        assignedByUserId: currentUserId,
        groupUserId,
        sourceType: undefined, // Có thể để undefined hoặc set mặc định
      })

      showToast({
        type: "SUCCESS",
        status: "success",
        title: "Đã tạo task thành công",
      })

      // Reset form
      setCustomerName("")
      setPhone("")
      setAssignedUserId(null)

      onSuccess?.()
      onClose()
    } catch (error: any) {
      showToast({
        type: "ERROR",
        status: "failed",
        title: "Không thể tạo task",
        content: error?.message || "Vui lòng thử lại sau",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleClose = () => {
    if (!submitting) {
      setCustomerName("")
      setPhone("")
      setAssignedUserId(null)
      onClose()
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Tạo tác nghiệp mới"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tên khách hàng
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Nhập tên khách hàng"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Số điện thoại <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Nhập số điện thoại"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Người đảm nhận <span className="text-red-500">*</span>
              </label>
              {canAssignToOthers ? (
                <DefaultSelectDropdown<Option>
                  options={assignableUsers}
                  value={
                    assignableUsers.find((u) => u.value === assignedUserId) ||
                    null
                  }
                  onChange={(opt) => setAssignedUserId(opt?.value || null)}
                  getLabel={(opt) => opt.label}
                  getValue={(opt) => opt.value}
                  placeholder="Chọn người đảm nhận"
                  disabled={submitting}
                  buttonClassName="w-full"
                />
              ) : (
                <div className="px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-600 text-sm">
                  {currentUser?.fullName || currentUser?.username || "Bạn"}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={handleClose}
                disabled={submitting}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-md hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {submitting && <LuLoader size={16} className="animate-spin" />}
                Tạo task
              </button>
            </div>
          </form>
    </Modal>
  )
}

