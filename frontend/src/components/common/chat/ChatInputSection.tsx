"use client"

import { ChatTextarea } from "@/components/common/chat/ChatTextarea"
import { ImageIcon, Paperclip, SendHorizontal, VideoIcon, X, Loader2 } from "lucide-react"
import Image from "next/image"
import { memo, useRef } from "react"
import { getFacebookPictureUrl } from "@/lib/utils/facebook"

interface ChatInputSectionProps {
  input: string
  setInput: (value: string) => void
  sending: boolean
  onSend: () => void
  onFileSelect: (files: FileList | null) => void
  selectedFiles: File[]
  onRemoveFile: (index: number) => void
  pageId?: string
  pageName?: string
  channelId?: number
}

// Memo component - chỉ rerender khi props thay đổi
export const ChatInputSection = memo(function ChatInputSection({
  input,
  setInput,
  sending,
  onSend,
  onFileSelect,
  selectedFiles,
  onRemoveFile,
  pageId,
  pageName,
  channelId,
}: ChatInputSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  return (
    <>
      {/* Input */}
      <div className="rounded-lg border border-line bg-white m-4">
        <div className="flex flex-col">
          <div className="flex items-center px-3 py-3">
            {/* Textarea */}
            <ChatTextarea
              value={input}
              onChange={setInput}
              onSubmit={onSend}
              placeholder={sending ? "Đang gửi tin nhắn..." : "Nhập tin nhắn..."}
              disabled={false}
              maxHeight={120}
              className="flex items-center"
              onFileAttach={() => fileInputRef.current?.click()}
            />

            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={(e) => onFileSelect(e.target.files)}
              className="hidden"
            />

            {/* Send button */}
            <button
              type="button"
              onClick={onSend}
              disabled={sending || (!input.trim() && selectedFiles.length === 0)}
              className="h-fit p-2 rounded-full text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-all duration-200 hover:scale-110 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:text-slate-600 disabled:hover:bg-transparent flex-shrink-0"
            >
              {sending ? (
                <Loader2 size={20} className="animate-spin text-blue-600" />
              ) : (
                <SendHorizontal size={20} />
              )}
            </button>
          </div>

          {/* File preview */}
          {selectedFiles.length > 0 && (
            <div className="px-3 pb-3">
              <div className="flex flex-wrap gap-2">
                {selectedFiles.map((file, index) => (
                  <div
                    key={index}
                    className="relative group bg-slate-50 border border-slate-200 rounded-md p-2.5 pr-9 flex items-center gap-2.5 text-sm hover:bg-slate-100 transition-all duration-200"
                  >
                    {/* Loading overlay */}
                    {sending && (
                      <div className="absolute inset-0 bg-white/80 rounded-md flex items-center justify-center">
                        <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                      </div>
                    )}
                    
                    {file.type.startsWith("image/") && (
                      <div className="p-1.5 rounded-md bg-gradient-to-br from-blue-100 to-blue-200">
                        <ImageIcon className="w-4 h-4 text-blue-600" />
                      </div>
                    )}
                    {file.type.startsWith("video/") && (
                      <div className="p-1.5 rounded-md bg-gradient-to-br from-purple-100 to-purple-200">
                        <VideoIcon className="w-4 h-4 text-purple-600" />
                      </div>
                    )}
                    {!file.type.startsWith("image/") && !file.type.startsWith("video/") && (
                      <div className="p-1.5 rounded-md bg-gradient-to-br from-slate-100 to-slate-200">
                        <Paperclip className="w-4 h-4 text-slate-600" />
                      </div>
                    )}
                    <span className="text-slate-700 font-medium max-w-[150px] truncate text-[0.8rem]">
                      {file.name}
                    </span>
                    {!sending && (
                      <button
                        type="button"
                        onClick={() => onRemoveFile(index)}
                        className="absolute -right-1 -top-1 p-1 rounded-full bg-red-500 hover:bg-red-600 text-white opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-md hover:scale-110 active:scale-95"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Avatar and Page Name */}
          <div className="flex items-center gap-3 px-3 pb-3 pt-2 border-t border-line">
            {pageId ? (
              <div className="min-w-[36px] min-h-[36px] max-w-[36px] max-h-[36px] rounded-full flex-shrink-0 overflow-hidden border border-line">
                <Image
                  src={getFacebookPictureUrl(pageId)}
                  alt={pageId}
                  width={34}
                  height={34}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="w-[34px] h-[34px] rounded-full bg-gradient-to-br from-green-500 to-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                {pageName?.charAt(0)?.toUpperCase() || (channelId ? `C${channelId}`.slice(-2) : "CH")}
              </div>
            )}
            {pageName && (
              <span className="text-[0.8rem] font-semibold text-slate-700 truncate">
                {pageName}
              </span>
            )}
          </div>
        </div>
      </div>
    </>
  )
})
