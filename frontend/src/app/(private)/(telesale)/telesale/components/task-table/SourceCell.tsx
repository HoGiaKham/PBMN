import Image from "next/image"
import { TelesalesTaskMessageMetadata } from "@/features/telesales/types"
import { TelesalesTaskSourceType } from "@/lib/shared/enums/telesales.enums"
import { getFacebookPictureUrl } from "@/lib/constants/facebook"

interface SourceCellProps {
  sourceType?: TelesalesTaskSourceType | null
  metadata?: TelesalesTaskMessageMetadata | null
}

export default function SourceCell({ sourceType, metadata }: SourceCellProps) {
  const isFacebookPage = sourceType === TelesalesTaskSourceType.FACEBOOK_PAGE
  const providerId = metadata?.providerId
  const providerName = metadata?.providerName
  const flowName = metadata?.flowName

  if (!sourceType) {
    return <span className="text-xs text-gray-400">-</span>
  }

  return (
    <div>
      <div className="flex flex-col gap-1">
        {isFacebookPage && providerId && (
          <div className="flex items-center gap-2">
            {providerId && (
              <div className="relative w-6 h-6 rounded-full overflow-hidden flex-shrink-0">
                <Image
                  src={getFacebookPictureUrl(providerId, "large")}
                  alt={providerName || "Page"}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
            )}
            {providerName && (
              <span className="text-[0.675rem] tracking-tight font-semibold text-slate-600 line-clamp-2" title={providerName}>
                {providerName}
              </span>
            )}
          </div>
        )}
        {flowName && (
          <span className="text-xs text-slate-500 truncate" title={flowName}>
            {flowName}
          </span>
        )}
      </div>
    </div>
  )
}

