import { TelesalesTaskSourceType } from "@/lib/shared/enums/telesales.enums"
import { formatDate } from "@/lib/server"
import Link from "next/link"
import React from "react"

interface ColumnSourceAndCreatedAtProps {
  sourceType?: TelesalesTaskSourceType | null
  providerName?: string | null
  flowName?: string | null
  createdAt: string
  channelId?: string | null
}

function ColumnSourceAndCreatedAt({
  sourceType,
  providerName,
  flowName,
  createdAt,
  channelId,
}: ColumnSourceAndCreatedAtProps) {
  const chatLink = channelId ? `/chat/${channelId}` : null

  return (
    <td className="px-2 py-2 border-b border-line align-top">
      {sourceType ? (
        <div>
          <div className="flex flex-col gap-1">
            {providerName && (
              <div className="flex items-center gap-2">
                {chatLink ? (
                  <Link 
                    href={chatLink as any} 
                    target="_blank"
                    prefetch={false}
                    className="hover:underline"
                  >
                    <span
                      className="text-[0.75rem] tracking-tight font-semibold text-slate-800 line-clamp-1 hover:text-primary transition-colors cursor-pointer"
                      title={providerName}
                    >
                      {providerName}
                    </span>
                  </Link>
                ) : (
                  <span
                    className="text-[0.75rem] tracking-tight font-semibold text-slate-800 line-clamp-1"
                    title={providerName}
                  >
                    {providerName}
                  </span>
                )}
              </div>
            )}
            {flowName && (
              <p className="text-[0.75rem] text-slate-500 line-clamp-1 italic">Nguồn: {flowName}</p>
            )}
            <div className="text-[0.75rem] text-slate-700 tracking-tight">
              Ngày tạo: {formatDate(createdAt, "HH:mm dd/MM/yyyy")}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          <span className="text-xs text-gray-400">-</span>
          <div className="text-[0.75rem] text-slate-700 tracking-tight">
            Ngày tạo: {formatDate(createdAt, "HH:mm dd/MM/yyyy")}
          </div>
        </div>
      )}
    </td>
  )
}

export default React.memo(ColumnSourceAndCreatedAt)
