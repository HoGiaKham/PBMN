import React, { useCallback, useState } from "react"
import { FiUserCheck } from "react-icons/fi"
import { HiOutlineDocumentDuplicate } from "react-icons/hi2"
import { LuSearch } from "react-icons/lu"
import { MdContentCopy } from "react-icons/md"
import clsx from "clsx"
import type { TelesalesTask, TelesalesTaskMessageMetadata } from "@/features/telesales/types"

interface ColumnCustomerProps {
  task: TelesalesTask
  onOpenCustomerLookup?: (task: TelesalesTask) => void
  disabled?: boolean
}

function ColumnCustomer({ task, onOpenCustomerLookup, disabled = false }: ColumnCustomerProps) {
  const [phoneCopied, setPhoneCopied] = useState(false)

  const handleCopyPhone = useCallback(async () => {
    if (!task.phone) return
    try {
      await navigator.clipboard.writeText(task.phone)
      setPhoneCopied(true)
      setTimeout(() => setPhoneCopied(false), 2000)
    } catch (error) {
      console.error("Failed to copy phone:", error)
    }
  }, [task.phone])

  const metadata = task.metadata as TelesalesTaskMessageMetadata | undefined

  return (
    <td className="px-2 py-2 border-b border-line align-top relative">
      {((task.isOldCustomer && task.customerId) ||
        metadata?.duplicatePhoneSameChannel ||
        metadata?.duplicatePhoneDifferentChannel) && (
        <div className="flex absolute bottom-1 right-1 gap-1 z-10">
          {task.isOldCustomer && task.customerId && (
            <p
              className="outline-none flex items-center justify-center text-red-800 transition-colors p-0.5"
              title="Khách hàng cũ"
            >
              <FiUserCheck size={15} />
            </p>
          )}

          {metadata?.duplicatePhoneSameChannel && (
            <p
              className={clsx(
                "outline-none flex items-center justify-center text-red-800 transition-colors p-0.5",
              )}
              title="Số điện thoại trùng với trang này"
            >
              <HiOutlineDocumentDuplicate size={15} />
            </p>
          )}

          {metadata?.duplicatePhoneDifferentChannel && metadata?.duplicatePhoneSameFlow && (
            <p
              className={clsx(
                "outline-none flex items-center justify-center transition-colors p-0.5 text-blue-800",
              )}
              title="Số điện thoại trùng với trang khác trong cùng nguồn"
            >
              <HiOutlineDocumentDuplicate size={15} />
            </p>
          )}
        </div>
      )}

      {onOpenCustomerLookup && (
        <button
          type="button"
          tabIndex={-1}
          onClick={() => !disabled && onOpenCustomerLookup(task)}
          disabled={disabled}
          className={disabled
            ? "outline-none absolute top-1 right-1 flex items-center justify-center text-gray-300 cursor-not-allowed p-0.5 z-10"
            : "outline-none absolute top-1 right-1 flex items-center justify-center text-gray-400 hover:text-primary transition-colors p-0.5 z-10"
          }
          title={disabled ? "Task đã bị khóa" : "Tra cứu khách hàng"}
        >
          <LuSearch size={14} />
        </button>
      )}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1.5">
          <div
            className="text-[0.85rem] text-slate-800 font-semibold truncate flex-1"
            title={task.customerName || undefined}
          >
            {task.customerName || "-"}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={disabled ? undefined : handleCopyPhone}
            disabled={disabled}
            className={disabled
              ? "text-[0.75rem] text-gray-500 font-semibold flex items-center gap-1 cursor-not-allowed"
              : "text-[0.75rem] text-blue-700 font-semibold hover:text-blue-800 transition-colors flex items-center gap-1"
            }
            title={disabled ? "Task đã bị khóa" : "Click để copy số điện thoại"}
          >
            {task.phone || "-"}
            <MdContentCopy size={13} className={phoneCopied ? "text-green-800" : ""} />
          </button>
          {phoneCopied && (
            <span className="text-[0.7rem] text-green-800 font-semibold animate-fade-in">
              Đã sao chép
            </span>
          )}
        </div>
      </div>
    </td>
  )
}

export default React.memo(ColumnCustomer)

