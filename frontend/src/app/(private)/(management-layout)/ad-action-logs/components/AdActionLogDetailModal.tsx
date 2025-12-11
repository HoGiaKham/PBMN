"use client"

import type { AdActionLog } from "@/features/marketing/facebook-ad-action/types/ad-action-log"
import CreateLogTree from "./CreateLogTree"
import { LuFileText as FileText } from "react-icons/lu"
import { AdActionType } from "@/features/marketing/facebook-ad-action/types/enums/ad-action-log.enum"
import PauseLogList from "./PauseLogList"
import clsx from "clsx"
import { BASE_LABEL_CLASS } from "@/components/common/form"

type Props = {
  log?: AdActionLog
  onClose: () => void
}

/** Render content theo actionType */
function ActionLogContent({ log }: { log: AdActionLog }) {
  switch (log.actionType) {
    case AdActionType.CREATE_NEW_AD:
      return <CreateLogTree log={log} />
    case AdActionType.PAUSE_AD:
      return <PauseLogList log={log} />
    default:
      return (
        <pre className="bg-gray-100 p-2 rounded text-xs overflow-x-auto">
          {JSON.stringify(log.payload, null, 2)}
        </pre>
      )
  }
}

/** Modal chính */
export function AdActionLogDetailModal({ log, onClose }: Props) {
  if (!log) return null
  const STATUS_MAP: Record<string, any> = {
    SUCCESS: {
      variant: "active",
      label: "Thành công",
    },
    FAILED: {
      variant: "failed",
      label: "Thất bại",
    },
    PENDING: {
      variant: "pending",
      label: "Đang xử lý",
    },
  }
  return (
    <div className="flex flex-col min-w-[65vw] max-w-[65vw] min-h-[75vh] max-h-[75vh] bg-white">
      {/* Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="p-4 text-sm">
          {/* Mô tả */}
          <div className="mb-3">
            <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Mô tả: {log.description || "-"}</p>
          </div>

          {/* Tài khoản */}
          <div className="mb-3">
            <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Tài khoản quảng cáo</p>
            <p className="text-slate-700">
              {log.adAccountId}
              <span
                className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                  log.status === "SUCCESS"
                    ? "bg-green-100 text-green-700"
                    : log.status === "FAILED"
                      ? "bg-red-100 text-red-700"
                      : "bg-gray-100 text-gray-600"
                }`}
              >
                {STATUS_MAP[log.status].label}
              </span>
            </p>
          </div>

          {/* Quảng cáo gốc */}
          <div>
            <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Danh sách quảng cáo gốc</p>
            {log.sourceAdIds?.length ? (
              <ul className="flex flex-wrap gap-6 text-slate-700">
                {log.sourceAdIds.map((id: string) => (
                  <li key={id} className="flex items-center text-xs">
                    <FileText size={14} className="mr-1 text-slate-500" />
                    {id}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-400 text-xs">Không có</p>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-line">
          <ActionLogContent log={log} />
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-end border-t border-line p-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded border border-line bg-white px-3 py-2 text-[13px] hover:bg-gray-50"
        >
          Đóng
        </button>
      </div>
    </div>
  )
}
