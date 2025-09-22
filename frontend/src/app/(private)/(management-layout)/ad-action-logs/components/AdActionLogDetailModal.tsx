"use client"

import { AdActionLog } from "@/features/marketing/facebook-ad-action/types/ad-action-log"
import CreateLogTree from "./CreateLogTree"

type Props = {
  log?: AdActionLog
  onClose: () => void
}

/** Render content theo actionType */
function ActionLogContent({ log }: { log: AdActionLog }) {
  switch (log.actionType) {
    case "CREATE":
      return <CreateLogTree payload={log.payload} />
    case "PAUSE":
      return (
        <p>
          ⏸ Đã tạm dừng {log.entityType} ID:{" "}
          <span className="font-mono">{log.sourceAdId}</span>
        </p>
      )
    case "RESUME":
      return (
        <p>
          ▶️ Đã khôi phục {log.entityType} ID:{" "}
          <span className="font-mono">{log.sourceAdId}</span>
        </p>
      )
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

  return (
    <div className="flex flex-col min-w-[60vw] max-w-[60vw] min-h-[70vh] max-h-[70vh] bg-white rounded-md shadow-md">
      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        <div>
          <p className="font-medium mb-1">Mô tả</p>
          <p className="text-slate-700">{log.description || "-"}</p>
        </div>

        <div>
          <p className="font-medium mb-1">Chi tiết hành động</p>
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
