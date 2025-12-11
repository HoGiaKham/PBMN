import type { TelesalesTaskMessageMetadata } from "@/features/telesales/types"
import { TelesalesTaskSourceType } from "@/lib/shared/enums/telesales.enums"

interface SourceCellProps {
  sourceType?: TelesalesTaskSourceType | null
  metadata?: TelesalesTaskMessageMetadata | null
  flow?: {
    id: string
    name: string
  } | null
}

export default function SourceCell({ sourceType, metadata, flow }: SourceCellProps) {
  const isFacebookPage = sourceType === TelesalesTaskSourceType.FACEBOOK_PAGE
  const providerId = metadata?.providerId
  const providerName = metadata?.providerName

  if (!sourceType) {
    return <span className="text-xs text-gray-400">-</span>
  }

  return (
    <div>
      <div className="flex flex-col gap-1">
        {isFacebookPage && providerId && (
          <div className="flex items-center gap-2">
            {/* {providerId && (
              <div className="relative w-6 h-6 rounded-full overflow-hidden shrink-0">
                <Image
                  src={getFacebookPictureUrl(providerId, "large")}
                  alt={providerName || "Page"}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
            )} */}
            {providerName && (
              <span
                className="text-[0.75rem] tracking-tight font-semibold text-slate-800 line-clamp-1"
                title={providerName}
              >
                {providerName}
              </span>
            )}
          </div>
        )}
        {flow?.name && (
          <p className="text-[0.75rem] text-slate-500 line-clamp-1 italic">Nguồn: {flow.name}</p>
        )}
      </div>
    </div>
  )
}
