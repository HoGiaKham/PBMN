"use client"

import { ConversationListItemSkeleton } from "@/components/common/chat/conversation-sidebar/ConversationListItem"
import MessageSkeleton from "@/components/common/chat/chat-section/MessageSkeleton"

/**
 * Skeleton component cho trang chat
 * Hiển thị khi đang đợi API trả về channel hoặc groupChannelChat
 */
export default function ChatPageSkeleton() {
  return (
    <div className="h-[calc(100vh-var(--header-height))] w-full flex text-sm">
      {/* Left Sidebar Skeleton */}
      <div className="flex min-w-[380px] max-w-[380px]">
        <div className="h-screen-minus-header flex-1 border-r border-line flex flex-col bg-white relative">
          {/* Header Skeleton */}
          <div className="relative p-2 border-b border-line w-full">
            <div className="bg-slate-50 outline-none w-full p-1 border border-line rounded-df flex items-center gap-2.5 animate-pulse">
              {/* Avatar skeleton */}
              <div className="min-w-[40px] min-h-[40px] max-w-[40px] max-h-[40px] rounded-df bg-slate-200" />
              <div className="text-left flex-1 overflow-hidden space-y-1.5">
                {/* Title skeleton */}
                <div className="h-4 bg-slate-200 rounded w-2/3" />
                {/* Subtitle skeleton */}
                <div className="h-3 bg-slate-200 rounded w-1/2" />
              </div>
              {/* Dropdown icon skeleton */}
              <div className="w-[18px] h-[18px] bg-slate-200 rounded" />
            </div>
          </div>

          {/* Search Skeleton */}
          <div className="p-2 border-b border-line w-full">
            <div className="h-9 bg-slate-200 rounded-md animate-pulse" />
          </div>

          {/* Conversation List Skeleton */}
          <div className="flex-1 overflow-y-auto">
            {Array.from({ length: 8 }).map((_, i) => (
              <ConversationListItemSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>

      {/* Main Content Skeleton */}
      <main className="flex-1 flex flex-col h-full min-h-full overflow-hidden">
        {/* Chat Message Header Skeleton */}
        <div className="min-h-[68px] max-h-[68px] p-2 border-b border-line flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* Avatar skeleton */}
            <div className="min-w-[44px] min-h-[44px] max-w-[44px] max-h-[44px] rounded-full bg-slate-200 animate-pulse" />
            <div className="flex flex-col gap-0.5">
              {/* Name skeleton */}
              <div className="h-4 bg-slate-200 rounded w-32 animate-pulse" />
              {/* Badge and date skeleton */}
              <div className="flex items-center gap-2 mt-1">
                <div className="h-5 bg-slate-200 rounded-full w-16 animate-pulse" />
                <div className="h-3 bg-slate-200 rounded w-20 animate-pulse" />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Action buttons skeleton */}
            <div className="h-8 w-8 bg-slate-200 rounded-full animate-pulse" />
            <div className="h-8 w-8 bg-slate-200 rounded-full animate-pulse" />
            <div className="h-8 w-8 bg-slate-200 rounded-full animate-pulse" />
          </div>
        </div>

        {/* Chat Message Area Skeleton */}
        <div className="flex-1 overflow-y-auto">
          <MessageSkeleton />
        </div>
      </main>

      {/* Right Sidebar Info Skeleton */}
      <div className="min-w-[380px] max-w-[380px] border-l border-line bg-white">
        <div className="h-full p-4 space-y-4 animate-pulse">
          {/* Header skeleton */}
          <div className="flex items-center justify-between border-b border-line pb-3">
            <div className="h-5 bg-slate-200 rounded w-24" />
            <div className="h-6 w-6 bg-slate-200 rounded" />
          </div>
          {/* Content skeleton */}
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="h-3 bg-slate-200 rounded w-20" />
              <div className="h-8 bg-slate-200 rounded w-full" />
            </div>
            <div className="space-y-2">
              <div className="h-3 bg-slate-200 rounded w-24" />
              <div className="h-8 bg-slate-200 rounded w-full" />
            </div>
            <div className="space-y-2">
              <div className="h-3 bg-slate-200 rounded w-28" />
              <div className="h-20 bg-slate-200 rounded w-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

