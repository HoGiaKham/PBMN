"use client"

import type { NotificationStatus, NotificationType } from "@/features/notification/types"
import clsx from "clsx"
import {
  LuBan as Ban,
  LuCircleCheckBig as CircleCheckBig,
  LuInfo as Info,
  LuLoader as Loader,
  LuMessageCircle as MessageCircle,
  LuX as X,
} from "react-icons/lu"
import { toast } from "sonner"

interface ToastMessageProps {
  id?: string | number
  status: NotificationStatus
  title?: string
  content?: string
  toastType?: NotificationType
}

interface ShowToastParams {
  status: NotificationStatus
  title: string
  content?: string
  type?: NotificationType
  duration?: number
}

export function showToast({
  status,
  title,
  content,
  type: _type = "SYSTEM",
  duration = 4000,
}: ShowToastParams) {
  toast.custom(
    (id) => (
      <ToastMessage id={id} status={status} title={title} content={content} toastType={_type} />
    ),
    {
      duration,
    },
  )
}

/**
 * Helper functions để dùng nhanh toast với default values
 * Cho phép override nếu cần
 */

interface QuickToastParams {
  title: string
  content?: string
  duration?: number
  type?: NotificationType
}

/**
 * Hiển thị success toast
 */
export function showSuccessToast({ title, content, duration, type = "SUCCESS" }: QuickToastParams) {
  showToast({
    status: "success",
    title,
    content,
    type,
    duration,
  })
}

/**
 * Hiển thị error toast
 */
export function showErrorToast({ title, content, duration, type = "ERROR" }: QuickToastParams) {
  showToast({
    status: "failed",
    title,
    content,
    type,
    duration,
  })
}

/**
 * Hiển thị info toast
 */
export function showInfoToast({ title, content, duration, type = "INFO" }: QuickToastParams) {
  showToast({
    status: "default",
    title,
    content,
    type,
    duration,
  })
}

/**
 * Hiển thị warning toast
 */
export function showWarningToast({ title, content, duration, type = "WARNING" }: QuickToastParams) {
  showToast({
    status: "default",
    title,
    content,
    type,
    duration,
  })
}

/**
 * Hiển thị processing toast
 */
export function showProcessingToast({
  title,
  content,
  duration,
  type = "SYSTEM",
}: QuickToastParams) {
  showToast({
    status: "processing",
    title,
    content,
    type,
    duration,
  })
}

export function ToastMessage({ id, status, title, content, toastType }: ToastMessageProps) {
  const getStatusStyle = () => {
    switch (status) {
      case "success":
        return "border-green-900 bg-green-50 text-green-900"
      case "failed":
        return "border-red-900 bg-red-50 text-red-900"
      case "processing":
        return "border-blue-900 bg-blue-50 text-blue-900"
      case "new_message":
        return "border-blue-900 bg-blue-50 text-blue-900"
      default:
        return "border-blue-900 bg-blue-50 text-blue-900"
    }
  }

  return (
    <div
      className={clsx(
        "w-full overflow-hidden px-2.5 py-2.5 rounded-md border flex items-center justify-between gap-2.5",
        getStatusStyle(),
      )}
    >
      <NotificationIcon status={status} />
      <div className="flex-1 max-w-[325px] min-w-[325px]">
        {title && (
          <p className="-mt-0.5 truncate w-full tracking-tight text-[0.95rem] font-bold select-none">
            {title}
          </p>
        )}
        {content && (
          <p className="line-clamp-1 w-full text-[0.8rem] tracking-tight !font-semibold text-slate-700 select-none">
            {content}
          </p>
        )}
      </div>

      <button
        onClick={() => toast.dismiss(id)}
        className={clsx(
          "p-1 rounded-full transition-all duration-200",
          status === "success" && "text-green-900 hover:bg-green-100",
          status === "failed" && "text-red-900 hover:bg-red-100",
          status === "processing" && "text-blue-900 hover:bg-blue-100",
          status === "new_message" && "text-purple-900 hover:bg-purple-100",
          !["success", "failed", "processing", "new_message"].includes(status) &&
            "text-blue-900 hover:bg-blue-100",
        )}
        data-toast-type={toastType}
      >
        <X size={18} />
      </button>
    </div>
  )
}

type NotificationIconProps = { status: NotificationStatus }

const NotificationIcon = ({ status }: NotificationIconProps) => {
  const baseWrapper =
    "min-w-[40px] w-[40px] min-h-[40px] h-[40px] rounded-df flex items-center justify-center"
  switch (status) {
    case "success":
      return (
        <div className={clsx(baseWrapper, "bg-green-900")}>
          <CircleCheckBig size={19} className="text-white" />
        </div>
      )
    case "failed":
      return (
        <div className={clsx(baseWrapper, "bg-red-900")}>
          <Ban size={19} className="text-white" />
        </div>
      )
    case "processing":
      return (
        <div className={clsx(baseWrapper, "bg-blue-900")}>
          <Loader
            size={19}
            className="text-white animate-spin"
            style={{ animationDuration: "4s" }}
          />
        </div>
      )
    case "new_message":
      return (
        <div className={clsx(baseWrapper, "bg-blue-900")}>
          <MessageCircle size={19} className="text-white" />
        </div>
      )
    default:
      return (
        <div className={clsx(baseWrapper, "bg-blue-900")}>
          <Info size={19} className="text-white" />
        </div>
      )
  }
}
