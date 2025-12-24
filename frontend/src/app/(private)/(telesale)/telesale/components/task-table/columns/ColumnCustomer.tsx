import React, { useCallback, useState, useRef, useEffect } from "react"
import { FiUserCheck } from "react-icons/fi"
import { HiOutlineDocumentDuplicate } from "react-icons/hi2"
import { LuSearch, LuCheck, LuX } from "react-icons/lu"
import { MdContentCopy, MdEdit } from "react-icons/md"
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
  const [isEditingName, setIsEditingName] = useState(false)
  const [isEditingPhone, setIsEditingPhone] = useState(false)
  const [editedName, setEditedName] = useState(task.customerName || "")
  const [editedPhone, setEditedPhone] = useState(task.phone || "")
  const nameInputRef = useRef<HTMLInputElement>(null)
  const phoneInputRef = useRef<HTMLInputElement>(null)

  // Reset edited values when task changes
  useEffect(() => {
    setEditedName(task.customerName || "")
    setEditedPhone(task.phone || "")
  }, [task.customerName, task.phone])

  // Focus input when editing starts
  useEffect(() => {
    if (isEditingName && nameInputRef.current) {
      nameInputRef.current.focus()
      nameInputRef.current.select()
    }
  }, [isEditingName])

  useEffect(() => {
    if (isEditingPhone && phoneInputRef.current) {
      phoneInputRef.current.focus()
      phoneInputRef.current.select()
    }
  }, [isEditingPhone])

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

  const handleSaveCustomerInfo = useCallback(async () => {
    if (isSavingProp || !onSaveCustomerInfo) return

    const hasNameChanged = editedName !== (task.customerName || "")
    const hasPhoneChanged = editedPhone !== (task.phone || "")

    if (!hasNameChanged && !hasPhoneChanged) {
      setIsEditingName(false)
      setIsEditingPhone(false)
      return
    }

    const updatePayload: { customerName?: string; phone?: string } = {}
    if (hasNameChanged) {
      updatePayload.customerName = editedName.trim() || undefined
    }
    if (hasPhoneChanged) {
      updatePayload.phone = editedPhone.trim() || undefined
    }

    try {
      await onSaveCustomerInfo(task.id, updatePayload, () => {
        setIsEditingName(false)
        setIsEditingPhone(false)
      })
    } catch (error) {
      // Reset to original values on error
      setEditedName(task.customerName || "")
      setEditedPhone(task.phone || "")
    }
  }, [
    isSavingProp,
    editedName,
    editedPhone,
    task.customerName,
    task.phone,
    task.id,
    onSaveCustomerInfo,
  ])

  const handleCancelEdit = useCallback(() => {
    setEditedName(task.customerName || "")
    setEditedPhone(task.phone || "")
    setIsEditingName(false)
    setIsEditingPhone(false)
  }, [task.customerName, task.phone])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, field: "name" | "phone") => {
      if (e.key === "Enter") {
        e.preventDefault()
        if (field === "name" && isEditingPhone) {
          // If editing name and phone is also editing, just save
          handleSaveCustomerInfo()
        } else if (field === "name") {
          // If only editing name, switch to phone or save
          setIsEditingName(false)
          if (!isEditingPhone) {
            setIsEditingPhone(true)
          } else {
            handleSaveCustomerInfo()
          }
        } else if (field === "phone") {
          // If editing phone, save
          handleSaveCustomerInfo()
        }
      } else if (e.key === "Escape") {
        e.preventDefault()
        handleCancelEdit()
      }
    },
    [isEditingPhone, handleSaveCustomerInfo, handleCancelEdit],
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
        {/* Customer Name */}
        <div className="flex items-center gap-1">
          {isEditingName ? (
            <div className="flex items-center gap-1 flex-1 min-w-0">
              <input
                ref={nameInputRef}
                type="text"
                value={editedName}
                onChange={(e) => setEditedName(e.target.value)}
                onKeyDown={(e) => handleKeyDown(e, "name")}
                className="text-[0.85rem] font-semibold px-1.5 py-0.5 border border-blue-400 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 flex-1 min-w-0"
                disabled={isSavingProp}
                onClick={(e) => e.stopPropagation()}
              />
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
            </div>
          ) : (
            <div className="flex items-center gap-1 flex-1 min-w-0">
              <div
                className="text-[0.85rem] text-slate-800 font-semibold truncate flex-1"
                title={task.customerName || undefined}
              >
                {task.customerName || "-"}
              </div>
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
          )}
        </div>

        {/* Phone Number */}
        <div className="flex items-center gap-1">
          {isEditingPhone ? (
            <div className="flex items-center gap-1 flex-1 min-w-0">
              <input
                ref={phoneInputRef}
                type="text"
                value={editedPhone}
                onChange={(e) => setEditedPhone(e.target.value)}
                onKeyDown={(e) => handleKeyDown(e, "phone")}
                className="text-[0.75rem] font-semibold px-1.5 py-0.5 border border-blue-400 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 flex-1 min-w-0"
                disabled={isSavingProp}
                onClick={(e) => e.stopPropagation()}
              />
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
            </div>
          ) : (
            <div className="flex items-center gap-1 flex-1 min-w-0">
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
                <span className="truncate">{task.phone || "-"}</span>
                <MdContentCopy size={13} className={clsx("flex-shrink-0", phoneCopied && "text-green-800")} />
              </button>
              {!disabled && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setIsEditingPhone(true)
                  }}
                  className="p-0.5 text-gray-400 hover:text-blue-600 transition-colors flex-shrink-0"
                  title="Chỉnh sửa số điện thoại"
                >
                  <MdEdit size={14} />
                </button>
              )}
              {phoneCopied && (
                <span className="text-[0.7rem] text-green-800 font-semibold animate-fade-in flex-shrink-0">
                  Đã sao chép
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </td>
  )
}

export default React.memo(ColumnCustomer)

