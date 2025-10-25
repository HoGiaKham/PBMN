export default function MessageSkeleton() {
  return (
    <div className="space-y-4 p-4">
      {/* Inbound message skeleton */}
      <div className="flex items-start gap-2">
        <div className="w-8 h-8 rounded-full bg-slate-200 animate-pulse flex-shrink-0" />
        <div className="flex-1 max-w-[70%]">
          <div className="bg-white rounded-lg p-3 space-y-2">
            <div className="h-3 bg-slate-200 rounded animate-pulse w-3/4" />
            <div className="h-3 bg-slate-200 rounded animate-pulse w-1/2" />
          </div>
          <div className="h-2 bg-slate-200 rounded animate-pulse w-20 mt-1" />
        </div>
      </div>

      {/* Outbound message skeleton */}
      <div className="flex items-start gap-2 justify-end">
        <div className="flex-1 max-w-[70%] flex flex-col items-end">
          <div className="bg-blue-100 rounded-lg p-3 space-y-2 w-full">
            <div className="h-3 bg-blue-200 rounded animate-pulse w-2/3 ml-auto" />
            <div className="h-3 bg-blue-200 rounded animate-pulse w-1/3 ml-auto" />
          </div>
          <div className="h-2 bg-slate-200 rounded animate-pulse w-16 mt-1" />
        </div>
      </div>

      {/* Inbound message skeleton */}
      <div className="flex items-start gap-2">
        <div className="w-8 h-8 rounded-full bg-slate-200 animate-pulse flex-shrink-0" />
        <div className="flex-1 max-w-[70%]">
          <div className="bg-white rounded-lg p-3 space-y-2">
            <div className="h-3 bg-slate-200 rounded animate-pulse w-full" />
            <div className="h-3 bg-slate-200 rounded animate-pulse w-4/5" />
            <div className="h-3 bg-slate-200 rounded animate-pulse w-2/3" />
          </div>
          <div className="h-2 bg-slate-200 rounded animate-pulse w-24 mt-1" />
        </div>
      </div>

      {/* Outbound message skeleton */}
      <div className="flex items-start gap-2 justify-end">
        <div className="flex-1 max-w-[70%] flex flex-col items-end">
          <div className="bg-blue-100 rounded-lg p-3 space-y-2 w-full">
            <div className="h-3 bg-blue-200 rounded animate-pulse w-3/4 ml-auto" />
          </div>
          <div className="h-2 bg-slate-200 rounded animate-pulse w-20 mt-1" />
        </div>
      </div>

      {/* Inbound message skeleton */}
      <div className="flex items-start gap-2">
        <div className="w-8 h-8 rounded-full bg-slate-200 animate-pulse flex-shrink-0" />
        <div className="flex-1 max-w-[70%]">
          <div className="bg-white rounded-lg p-3 space-y-2">
            <div className="h-3 bg-slate-200 rounded animate-pulse w-1/2" />
          </div>
          <div className="h-2 bg-slate-200 rounded animate-pulse w-16 mt-1" />
        </div>
      </div>
    </div>
  )
}

