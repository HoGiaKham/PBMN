const inboundBubbleClasses =
  "bg-slate-200/80 rounded-md rounded-tr-sm p-3 space-y-2 animate-pulse"
const outboundBubbleClasses =
  "bg-slate-300/70 rounded-md rounded-bl-sm p-3 space-y-2 animate-pulse"
const lineClasses = "h-3 bg-slate-300/70 rounded-full animate-pulse"
const timestampClasses = "h-2 bg-slate-200/80 rounded-full animate-pulse"

export default function MessageSkeleton() {
  return (
    <div className="space-y-5 p-4">
      {/* Inbound message skeleton */}
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-full bg-slate-200 animate-pulse flex-shrink-0" />
        <div className="flex-1 max-w-[72%]">
          <div className={inboundBubbleClasses}>
            <div className={`${lineClasses} w-3/4`} />
            <div className={`${lineClasses} w-1/2`} />
          </div>
          <div className={`${timestampClasses} w-20 mt-2`} />
        </div>
      </div>

      {/* Outbound message skeleton */}
      <div className="flex items-start gap-3 justify-end">
        <div className="flex-1 max-w-[72%] flex flex-col items-end">
          <div className={`${outboundBubbleClasses} w-full`}>
            <div className={`${lineClasses} w-2/3 ml-auto`} />
            <div className={`${lineClasses} w-1/3 ml-auto`} />
          </div>
          <div className={`${timestampClasses} w-16 mt-2`} />
        </div>
      </div>

      {/* Inbound message skeleton */}
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-full bg-slate-200 animate-pulse flex-shrink-0" />
        <div className="flex-1 max-w-[72%]">
          <div className={inboundBubbleClasses}>
            <div className={`${lineClasses} w-full`} />
            <div className={`${lineClasses} w-4/5`} />
            <div className={`${lineClasses} w-2/3`} />
          </div>
          <div className={`${timestampClasses} w-24 mt-2`} />
        </div>
      </div>

      {/* Outbound message skeleton */}
      <div className="flex items-start gap-3 justify-end">
        <div className="flex-1 max-w-[72%] flex flex-col items-end">
          <div className={`${outboundBubbleClasses} w-full`}>
            <div className={`${lineClasses} w-3/4 ml-auto`} />
          </div>
          <div className={`${timestampClasses} w-20 mt-2`} />
        </div>
      </div>

      {/* Inbound message skeleton */}
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-full bg-slate-200 animate-pulse flex-shrink-0" />
        <div className="flex-1 max-w-[72%]">
          <div className={inboundBubbleClasses}>
            <div className={`${lineClasses} w-1/2`} />
          </div>
          <div className={`${timestampClasses} w-16 mt-2`} />
        </div>
      </div>
    </div>
  )
}
