"use client"

import { ChatTextarea } from "@/components/common/form/ChatTextarea"
import { ImageIcon, Paperclip, Plus, Send, VideoIcon, X } from "lucide-react"
import Image from "next/image"
import { memo, useRef, useState, useEffect } from "react"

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
  const [showAttachMenu, setShowAttachMenu] = useState(false)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Close menu khi click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (showAttachMenu && !target.closest(".attach-menu-container")) {
        setShowAttachMenu(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [showAttachMenu])

  return (
    <>
      {/* File preview */}
      {selectedFiles.length > 0 && (
        <div className="px-4 py-3 border-t border-slate-200 bg-gradient-to-b from-slate-50 to-white">
          <div className="flex flex-wrap gap-2">
            {selectedFiles.map((file, index) => (
              <div
                key={index}
                className="relative group bg-white border border-slate-200 rounded-lg p-2.5 pr-9 flex items-center gap-2.5 text-sm shadow-sm hover:shadow-md transition-all duration-200"
              >
                {file.type.startsWith("image/") && (
                  <div className="p-1.5 rounded-lg bg-gradient-to-br from-blue-100 to-blue-200">
                    <ImageIcon className="w-4 h-4 text-blue-600" />
                  </div>
                )}
                {file.type.startsWith("video/") && (
                  <div className="p-1.5 rounded-lg bg-gradient-to-br from-purple-100 to-purple-200">
                    <VideoIcon className="w-4 h-4 text-purple-600" />
                  </div>
                )}
                {!file.type.startsWith("image/") && !file.type.startsWith("video/") && (
                  <div className="p-1.5 rounded-lg bg-gradient-to-br from-slate-100 to-slate-200">
                    <Paperclip className="w-4 h-4 text-slate-600" />
                  </div>
                )}
                <span className="text-slate-700 font-medium max-w-[150px] truncate">
                  {file.name}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveFile(index)}
                  className="absolute -right-1 -top-1 p-1 rounded-full bg-red-500 hover:bg-red-600 text-white opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-md hover:scale-110 active:scale-95"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="px-4 py-8 border-t border-line bg-white">
        <div className="flex items-center gap-2">
          {/* Avatar */}
          {pageId ? (
            <div className="w-[36px] h-[36px] rounded-full flex-shrink-0 overflow-hidden border border-line">
              <Image
                src={`https://graph.facebook.com/v23.0/${pageId}/picture?type=large`}
                alt={pageId}
                width={36}
                height={36}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="w-[36px] h-[36px] rounded-full bg-gradient-to-br from-green-500 to-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
              {pageName?.charAt(0)?.toUpperCase() || (channelId ? `C${channelId}`.slice(-2) : "CH")}
            </div>
          )}
          {/* {pageName} */}

          {/* Textarea */}
          <ChatTextarea
            value={input}
            onChange={setInput}
            onSubmit={onSend}
            placeholder="Nhập tin nhắn... (Shift+Enter để xuống dòng)"
            disabled={sending}
            maxHeight={120}
            className="flex items-center"
          />

          {/* Attach button */}
          <div className="relative attach-menu-container">
            <button
              type="button"
              onClick={() => setShowAttachMenu(!showAttachMenu)}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-gradient-to-br from-slate-100 to-slate-200 hover:from-slate-200 hover:to-slate-300 text-slate-700 hover:text-slate-900 transition-all duration-200 hover:scale-105 active:scale-95 flex-shrink-0 shadow-sm"
            >
              <Plus className="w-5 h-5" />
            </button>

            {showAttachMenu && (
              <div className="absolute bottom-full right-0 mb-2 bg-white border border-slate-200 rounded-xl shadow-xl p-1.5 min-w-[180px] z-10 animate-in fade-in slide-in-from-bottom-2 duration-200">
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gradient-to-r hover:from-blue-50 hover:to-blue-100 text-left transition-all duration-200 group"
                >
                  <div className="p-2 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 group-hover:from-blue-500 group-hover:to-blue-600 transition-all duration-200">
                    <ImageIcon className="w-4 h-4 text-blue-600 group-hover:text-white transition-colors duration-200" />
                  </div>
                  <span className="font-medium text-slate-700 group-hover:text-blue-700">
                    Hình ảnh
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gradient-to-r hover:from-purple-50 hover:to-purple-100 text-left transition-all duration-200 group"
                >
                  <div className="p-2 rounded-full bg-gradient-to-br from-purple-100 to-purple-200 group-hover:from-purple-500 group-hover:to-purple-600 transition-all duration-200">
                    <VideoIcon className="w-4 h-4 text-purple-600 group-hover:text-white transition-colors duration-200" />
                  </div>
                  <span className="font-medium text-slate-700 group-hover:text-purple-700">
                    Video
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gradient-to-r hover:from-slate-50 hover:to-slate-100 text-left transition-all duration-200 group"
                >
                  <div className="p-2 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 group-hover:from-slate-500 group-hover:to-slate-600 transition-all duration-200">
                    <Paperclip className="w-4 h-4 text-slate-600 group-hover:text-white transition-colors duration-200" />
                  </div>
                  <span className="font-medium text-slate-700 group-hover:text-slate-700">
                    Tệp tin
                  </span>
                </button>
              </div>
            )}

            {/* Hidden file inputs */}
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => onFileSelect(e.target.files)}
              className="hidden"
            />
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              multiple
              onChange={(e) => onFileSelect(e.target.files)}
              className="hidden"
            />
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={(e) => onFileSelect(e.target.files)}
              className="hidden"
            />
          </div>

          {/* Send button */}
          <button
            type="button"
            onClick={onSend}
            disabled={sending || (!input.trim() && selectedFiles.length === 0)}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex-shrink-0 shadow-md hover:shadow-lg"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </>
  )
})
