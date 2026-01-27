"use client"

import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import Modal from "@/components/common/modal/Modal"
import { showToast } from "@/components/common/ToastMessage"
import { updateTelesalesTask } from "@/features/telesales/services/telesales-task.service"
import type { TelesalesTask } from "@/features/telesales/types"
import { useEffect, useMemo, useState } from "react"
import { LuLoader } from "react-icons/lu"
import { useTelesalesUserSettings } from "../../telesale/contexts/TelesalesUserSettingsContext"

interface ModalChangeAdsUserProps {
  isOpen: boolean
  onClose: () => void
  task: TelesalesTask | null
  onSuccess?: () => void
}

interface UserOption {
  id: string
  fullName: string
  username: string
}

export default function ModalChangeAdsUser({
  isOpen,
  onClose,
  task,
  onSuccess,
}: ModalChangeAdsUserProps) {
  const { getUsersByFlowId } = useTelesalesUserSettings()
  
  const [selectedUser, setSelectedUser] = useState<UserOption | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const userOptions = useMemo<UserOption[]>(() => {
  const users = getUsersByFlowId(task?.flowId || null)
    return users.map((u) => ({
      id: u.userId,
      fullName: u.fullName || u.username || "No Name",
      username: u.username || ""
    }))
  }, [getUsersByFlowId, task?.flowId])

  useEffect(() => {
    if (isOpen && task) {
      if (task.adsUserId) {
        const foundUser = userOptions.find(u => u.id === task.adsUserId)
        setSelectedUser(foundUser || { 
            id: task.adsUserId, 
            fullName: task.adsUser?.fullName || "Unknown", 
            username: task.adsUser?.username || "" 
        })
      } else {
        setSelectedUser(null)
      }
    }
  }, [isOpen, task, userOptions])
  const displayOptions = useMemo(() => {
    if (!selectedUser) return userOptions;
    
    const exists = userOptions.some(u => u.id === selectedUser.id);
    if (!exists) {
      return [selectedUser, ...userOptions];
    }
    return userOptions;
  }, [userOptions, selectedUser]);

  const handleSubmit = async () => {
    if (!task) return

    setSubmitting(true)
    try {
      await updateTelesalesTask(task.id, {
        adsUserId: selectedUser?.id || null, // null nếu bỏ chọn
      })

      showToast({
        type: "SUCCESS",
        status: "success",
        title: "Cập nhật thành công",
        content: "Đã thay đổi nhân viên quảng cáo",
      })

      onSuccess?.()
      onClose()
    } catch (error: any) {
      showToast({
        type: "ERROR",
        status: "failed",
        title: "Cập nhật thất bại",
        content: error?.message || "Vui lòng thử lại sau",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleClose = () => {
    if (!submitting) onClose()
  }


  return (
    <Modal title="Phân công nhân viên quảng cáo" isOpen={isOpen} onClose={handleClose}>
      <div className="w-[400px] flex flex-col bg-white">
        <div className="p-4 space-y-4">
          <div>
            <p className="text-sm text-gray-500 mb-4">
              Khách hàng: <span className="font-medium text-primary">{task?.customerName || task?.phone}</span>
            </p>
            
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Chọn nhân viên <span className="text-red-500">*</span>
            </label>
            
            <DefaultSelectDropdown<UserOption>
              options={displayOptions}
              value={selectedUser?.id}
              
              onChange={(opt) => setSelectedUser(opt)}
              
              getLabel={(opt) => opt.fullName || opt.username}
              getValue={(opt) => opt.id}
              
              placeholder="Chọn nhân viên"
              disabled={submitting}
              buttonClassName="w-full"
              contentMaxHeight="200px"
              
              allowClear={true}
              clearLabel="-- Bỏ gán --"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 p-4 border-t border-line">
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-md hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {submitting && <LuLoader size={16} className="animate-spin" />}
            Lưu thay đổi
          </button>
        </div>
      </div>
    </Modal>
  )
}