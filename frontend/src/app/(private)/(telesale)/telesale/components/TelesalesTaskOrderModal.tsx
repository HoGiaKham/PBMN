"use client"

import Modal from "@/components/common/modal/Modal"
import { TelesalesTask } from "@/features/telesales/types"
import TelesalesTaskOrderForm from "./TelesalesTaskOrderForm"

interface TaskOrderModalProps {
  task: TelesalesTask | null
  isOpen: boolean
  onClose: () => void
  onCreated?: () => void
}

export default function TelesalesTaskOrderModal({
  task,
  isOpen,
  onClose,
  onCreated,
}: TaskOrderModalProps) {
  const title = task
    ? `Tạo đơn hàng · ${task.customerName || task.phone || "Khách hàng"}`
    : "Tạo đơn hàng"

  return (
    <Modal title={title} isOpen={isOpen} onClose={onClose}>
      <div className="w-[92vw] max-w-5xl bg-slate-25">
        {task ? (
          <TelesalesTaskOrderForm
            task={task}
            onCancel={onClose}
            onSuccess={() => {
              onCreated?.()
              onClose()
            }}
          />
        ) : (
          <div className="p-6 text-center text-sm text-slate-500">
            Không tìm thấy thông tin khách hàng. Vui lòng thử lại.
          </div>
        )}
      </div>
    </Modal>
  )
}

