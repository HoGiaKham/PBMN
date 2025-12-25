import React, { useCallback, useState, useRef, useEffect } from "react"
import { FiUserCheck } from "react-icons/fi"
import { HiOutlineDocumentDuplicate } from "react-icons/hi2"
import { LuSearch, LuCheck, LuX } from "react-icons/lu"
import { MdEdit } from "react-icons/md"
import clsx from "clsx"
import type { TelesalesTask, TelesalesTaskMessageMetadata } from "@/features/telesales/types"

interface ColumnCustomerProps {
  task: TelesalesTask
  onOpenCustomerLookup?: (task: TelesalesTask) => void
  onTaskUpdated?: (task: TelesalesTask) => void
  onSaveCustomerInfo?: (
    taskId: string,
    updates: { customerName?: string; phone?: string },
    onSuccess?: () => void,
  ) => Promise<void>
  isSaving?: boolean
  disabled?: boolean
}

function ColumnCustomer({
  task,
  onOpenCustomerLookup,
  onTaskUpdated,
  onSaveCustomerInfo,
  isSaving: isSavingProp = false,
  disabled = false,
}: ColumnCustomerProps) {
  const [phoneCopied, setPhoneCopied] = useState(false)
  const [nameCopied, setNameCopied] = useState(false)
  const [isEditingName, setIsEditingName] = useState(false)
  const [editedName, setEditedName] = useState(task.customerName || "")
  const nameInputRef = useRef<HTMLInputElement>(null)

  // Reset edited values when task changes
  useEffect(() => {
    setEditedName(task.customerName || "")
  }, [task.customerName])

  // Focus input when editing starts
  useEffect(() => {
    if (isEditingName && nameInputRef.current) {
      nameInputRef.current.focus()
      nameInputRef.current.select()
    }
  }, [isEditingName])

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

  const handleCopyName = useCallback(async () => {
    if (!task.customerName || isEditingName) return
    try {
      await navigator.clipboard.writeText(task.customerName)
      setNameCopied(true)
      setTimeout(() => setNameCopied(false), 2000)
    } catch (error) {
      console.error("Failed to copy name:", error)
    }
  }, [task.customerName, isEditingName])

  const handleSaveCustomerInfo = useCallback(async () => {
    if (isSavingProp || !onSaveCustomerInfo) return

    const hasNameChanged = editedName !== (task.customerName || "")

    if (!hasNameChanged) {
      setIsEditingName(false)
      return
    }

    const updatePayload: { customerName?: string } = {
      customerName: editedName.trim() || undefined,
    }

    try {
      await onSaveCustomerInfo(task.id, updatePayload, () => {
        setIsEditingName(false)
      })
    } catch (error) {
      // Reset to original values on error
      setEditedName(task.customerName || "")
    }
  }, [isSavingProp, editedName, task.customerName, task.id, onSaveCustomerInfo])

  const handleCancelEdit = useCallback(() => {
    setEditedName(task.customerName || "")
    setIsEditingName(false)
  }, [task.customerName])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault()
        handleSaveCustomerInfo()
      } else if (e.key === "Escape") {
        e.preventDefault()
        handleCancelEdit()
      }
    },
    [handleSaveCustomerInfo, handleCancelEdit],
  )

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

      <div className="absolute top-1 right-1 flex items-center justify-center">
        {onOpenCustomerLookup && !isEditingName && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => !disabled && onOpenCustomerLookup(task)}
            disabled={disabled}
            className={disabled
              ? "outline-none text-gray-300 cursor-not-allowed p-0.5 z-10"
              : "outline-none text-gray-400 hover:text-primary transition-colors p-0.5 z-10"
            }
            title={disabled ? "Task đã bị khóa" : "Tra cứu khách hàng"}
          >
            <LuSearch size={14} />
          </button>
        )}
      </div>

      <div className="absolute bottom-1 right-1 flex items-center justify-center">
        {isEditingName && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                handleSaveCustomerInfo()
              }}
              disabled={isSavingProp}
              className="p-0.5 text-green-600 hover:text-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Lưu"
            >
              <LuCheck size={14} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                handleCancelEdit()
              }}
              disabled={isSavingProp}
              className="p-0.5 text-red-600 hover:text-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Hủy"
            >
              <LuX size={14} />
            </button>
          </>
        )}
        {!disabled && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setIsEditingName(true)
            }}
            className="p-0.5 text-gray-400 hover:text-blue-600 transition-colors flex-shrink-0"
            title="Chỉnh sửa tên khách hàng"
          >
            <MdEdit size={14} />
          </button>
        )}
      </div>

      <div className="flex flex-col gap-1 pr-5">
        {/* Customer Name */}
        <div className="flex items-center gap-1">
          {isEditingName ? (
            <div className="flex items-center gap-1 flex-1 min-w-0">
              <input
                ref={nameInputRef}
                type="text"
                value={editedName}
                onChange={(e) => setEditedName(e.target.value)}
                onKeyDown={handleKeyDown}
                className="text-[0.85rem] font-semibold px-1.5 py-0.5 border border-blue-400 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 flex-1 min-w-0"
                disabled={isSavingProp}
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          ) : (
            <div className="flex items-center gap-1 flex-1 min-w-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  if (!disabled) {
                    handleCopyName()
                  }
                }}
                disabled={disabled}
                className={disabled
                  ? "text-[0.85rem] text-slate-800 font-semibold truncate flex-1 cursor-default text-left max-w-fit"
                  : "text-[0.85rem] text-slate-800 font-semibold truncate flex-1 hover:text-blue-700 transition-colors cursor-pointer text-left max-w-fit"
                }
                title={disabled ? undefined : "Click để copy tên khách hàng"}
              >
                {task.customerName || "-"}
              </button>
              {nameCopied && (
                <span className="ml-1 text-[0.7rem] text-green-800 font-semibold animate-fade-in flex-shrink-0">
                  Đã sao chép
                </span>
              )}
            </div>
          )}
        </div>

        {/* Phone Number */}
        <div className="flex items-center gap-1">
          <div className="flex items-center gap-1 flex-1 min-w-0">
            <button
              type="button"
              onClick={disabled ? undefined : handleCopyPhone}
              disabled={disabled}
              className={disabled
                ? "text-[0.75rem] text-gray-500 font-semibold truncate cursor-not-allowed"
                : "text-[0.75rem] text-blue-700 font-semibold hover:text-blue-800 transition-colors truncate cursor-pointer"
              }
              title={disabled ? "Task đã bị khóa" : "Click để copy số điện thoại"}
            >
              {task.phone || "-"}
            </button>
            {phoneCopied && (
              <span className="ml-1 text-[0.7rem] text-green-800 font-semibold animate-fade-in flex-shrink-0">
                Đã sao chép
              </span>
            )}
          </div>
        </div>
      </div>
    </td>
  )
}

export default React.memo(ColumnCustomer)

