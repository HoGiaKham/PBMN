"use client"

import { sendFacebookMessage } from "@/features/facebook/services/facebook-message-service"
import { FacebookMessage } from "@/features/facebook/types"
import { Send, ChevronDown, Image as ImageIcon, Video as VideoIcon, Paperclip, Plus, X } from "lucide-react"
import React, { useEffect, useRef, useState } from "react"
import ChatMessageItem from "./message-render/ChatMessageItem"
import { ChatTextarea } from "@/components/common/form/ChatTextarea"
import { groupMessagesByTime } from "./message-render/messageUtils"
import Image from "next/image"

// Extended message type with optimistic update status
type MessageWithStatus = FacebookMessage & {
  status?: 'sending' | 'sent' | 'failed'
  tempId?: string // Temporary ID for optimistic updates
}

interface ChatMessagesProps {
  conversationId?: number
  channelId?: number
  psid?: string
  messages: FacebookMessage[]
  loading: boolean
  channelData?: {
    id: number
    name: string
    picture?: string
  }
}

export default function ChatMessage({
  conversationId,
  psid,
  channelId,
  messages,
  loading,
  channelData,
}: ChatMessagesProps) {
  const [input, setInput] = useState("")
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const [shouldAutoScroll, setShouldAutoScroll] = useState(true)
  const [newMessageCount, setNewMessageCount] = useState(0)
  const prevMessagesLengthRef = useRef(messages.length)
  const [showAttachMenu, setShowAttachMenu] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)
  
  // Track optimistic messages (messages being sent)
  const [optimisticMessages, setOptimisticMessages] = useState<MessageWithStatus[]>([])

  // Merge real messages with optimistic messages
  const displayMessages: MessageWithStatus[] = [...messages, ...optimisticMessages]
  
  // Group messages by time for better display
  const groupedMessages = groupMessagesByTime(displayMessages)

  // Clear optimistic messages and new message count when conversation changes
  useEffect(() => {
    setOptimisticMessages([])
    setNewMessageCount(0)
    setShouldAutoScroll(true)
    setSelectedFiles([])
    setShowAttachMenu(false)
    prevMessagesLengthRef.current = 0
  }, [conversationId])

  // Close attach menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (showAttachMenu && !target.closest('.attach-menu-container')) {
        setShowAttachMenu(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showAttachMenu])

  // Auto-remove optimistic messages when real messages arrive from socket
  useEffect(() => {
    if (messages.length === 0 || optimisticMessages.length === 0) return

    // Check if any real message matches an optimistic message
    const latestMessage = messages[messages.length - 1]
    const matchingOptimistic = optimisticMessages.find(
      opt => opt.message === latestMessage.message && 
             opt.direction === latestMessage.direction &&
             Math.abs(new Date(opt.sentAt).getTime() - new Date(latestMessage.sentAt).getTime()) < 5000
    )

    if (matchingOptimistic) {
      // Remove the optimistic message immediately since real message arrived
      setOptimisticMessages(prev => prev.filter(msg => msg.tempId !== matchingOptimistic.tempId))
    }
  }, [messages, optimisticMessages])

  // Check if user is at bottom of messages
  const checkIfAtBottom = () => {
    const container = messagesContainerRef.current
    if (!container) return true
    
    const threshold = 100 // pixels from bottom
    const isAtBottom = 
      container.scrollHeight - container.scrollTop - container.clientHeight < threshold
    
    return isAtBottom
  }

  // Handle scroll to detect if user scrolled up
  const handleScroll = () => {
    const isAtBottom = checkIfAtBottom()
    setShouldAutoScroll(isAtBottom)
    
    // Clear new message count if scrolled to bottom
    if (isAtBottom) {
      setNewMessageCount(0)
    }
  }

  // Scroll to bottom and clear badge
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
    setShouldAutoScroll(true)
    setNewMessageCount(0)
  }

  // Track new messages when user is not at bottom
  useEffect(() => {
    const newLength = messages.length
    const prevLength = prevMessagesLengthRef.current

    if (newLength > prevLength && !shouldAutoScroll) {
      // New messages arrived while user is scrolled up
      const diff = newLength - prevLength
      setNewMessageCount(prev => prev + diff)
    }

    prevMessagesLengthRef.current = newLength
  }, [messages.length, shouldAutoScroll])

  // Auto-scroll only when needed
  useEffect(() => {
    if (!loading && shouldAutoScroll) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
      setNewMessageCount(0) // Reset counter when scrolling to bottom
    }
  }, [displayMessages.length, loading, shouldAutoScroll])

  // Handle file selection
  const handleFileSelect = (files: FileList | null) => {
    if (!files || files.length === 0) return
    
    const newFiles = Array.from(files)
    setSelectedFiles(prev => [...prev, ...newFiles])
    setShowAttachMenu(false)
  }

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleSend = async () => {
    if ((!input.trim() && selectedFiles.length === 0) || sending || !psid || !conversationId || !channelId) return

    const messageText = input.trim()
    const tempId = `temp-${Date.now()}`
    
    // Create optimistic message immediately
    const optimisticMessage: MessageWithStatus = {
      id: -1,
      tempId,
      conversationId,
      message: messageText,
      senderPsid: psid,
      direction: 'outbound',
      sentAt: new Date().toISOString(),
      status: 'sending',
    }

    // Add optimistic message and ensure scroll to bottom
    setOptimisticMessages(prev => [...prev, optimisticMessage])
    setInput("")
    setSelectedFiles([]) // Clear selected files
    setShouldAutoScroll(true) // Force scroll when user sends message
    setSending(true)

    try {
      // TODO: Handle file uploads here if selectedFiles.length > 0
      const success = await sendFacebookMessage({
        psid,
        conversationId,
        channelId,
        message: messageText,
      })

      if (success) {
        // Optimistic message will be auto-removed when real message arrives from socket
        // Fallback: remove after 5s if socket doesn't deliver
        setTimeout(() => {
          setOptimisticMessages(prev => prev.filter(msg => msg.tempId !== tempId))
        }, 5000)
      } else {
        // Mark as failed
        setOptimisticMessages(prev =>
          prev.map(msg =>
            msg.tempId === tempId ? { ...msg, status: 'failed' as const } : msg
          )
        )
        alert("❌ Gửi tin nhắn thất bại")
      }
    } catch (error) {
      console.error(error)
      setOptimisticMessages(prev =>
        prev.map(msg =>
          msg.tempId === tempId ? { ...msg, status: 'failed' as const } : msg
        )
      )
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="h-[calc(100%-60px)] flex flex-col bg-slate-100 relative">
      <div 
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 p-4 overflow-y-auto custom-scrollbar space-y-4"
      >
        {loading ? (
          <div className="text-slate-700 text-[1rem] text-center mt-10 font-semibold">
            Đang tải tin nhắn...
          </div>
        ) : displayMessages.length === 0 ? (
          <div className="text-slate-700 text-[1rem] text-center mt-10 font-semibold">
            Không tìm thấy tin nhắn
          </div>
        ) : (
          groupedMessages.map((msg) => (
            <ChatMessageItem 
              key={msg.tempId || msg.id} 
              message={msg} 
              status={msg.status}
              showTimestamp={msg.showTimestamp}
              showDateSeparator={msg.showDateSeparator}
              dateSeparatorText={msg.dateSeparatorText}
            />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Floating badge for new messages */}
      {newMessageCount > 0 && (
        <div className="absolute bottom-20 left-1/2 transform -translate-x-1/2 z-10 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <button
            onClick={scrollToBottom}
            className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-full shadow-lg transition-all font-medium text-sm"
          >
            <ChevronDown className="w-4 h-4" />
            <span>
              {newMessageCount === 1 
                ? "1 tin nhắn mới" 
                : `${newMessageCount} tin nhắn mới`}
            </span>
          </button>
        </div>
      )}

      {/* File preview */}
      {selectedFiles.length > 0 && (
        <div className="px-4 py-3 border-t border-line bg-slate-50">
          <div className="flex flex-wrap gap-2">
            {selectedFiles.map((file, index) => (
              <div
                key={index}
                className="relative group bg-white border border-line rounded-lg p-2 pr-8 flex items-center gap-2 text-sm"
              >
                {file.type.startsWith('image/') && <ImageIcon className="w-4 h-4 text-blue-500" />}
                {file.type.startsWith('video/') && <VideoIcon className="w-4 h-4 text-purple-500" />}
                {!file.type.startsWith('image/') && !file.type.startsWith('video/') && (
                  <Paperclip className="w-4 h-4 text-slate-500" />
                )}
                <span className="text-slate-700 font-medium max-w-[150px] truncate">
                  {file.name}
                </span>
                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-700"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Nhập tin nhắn */}
      <div className="px-4 py-3 border-t border-line bg-white">
        <div className="flex items-center gap-2">
          {/* Channel Avatar */}
          {channelData?.picture ? (
            <div className="w-8 h-8 rounded-full flex-shrink-0 overflow-hidden">
              <Image 
                src={channelData.picture} 
                alt={channelData.name}
                width={32}
                height={32}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-500 to-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
              {channelData?.name?.charAt(0)?.toUpperCase() || (channelId ? `C${channelId}`.slice(-2) : 'CH')}
            </div>
          )}

          {/* Text input */}
          <ChatTextarea
            value={input}
            onChange={setInput}
            onSubmit={handleSend}
            placeholder="Nhập tin nhắn... (Shift+Enter để xuống dòng)"
            disabled={sending}
            maxHeight={120}
            className="flex items-center"
          />

          {/* File attach button */}
          <div className="relative attach-menu-container">
            <button
              type="button"
              onClick={() => setShowAttachMenu(!showAttachMenu)}
              className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-800 transition-colors flex-shrink-0"
            >
              <Plus className="w-4 h-4" />
            </button>

            {/* Attach menu */}
            {showAttachMenu && (
              <div className="absolute bottom-full right-0 mb-2 bg-white border border-line rounded-lg shadow-lg p-2 min-w-[160px] z-10">
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 text-left transition-colors"
                >
                  <div className="p-2 rounded-full bg-blue-100">
                    <ImageIcon className="w-4 h-4 text-blue-600" />
                  </div>
                  <span className="font-medium text-slate-700">Hình ảnh</span>
                </button>
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 text-left transition-colors"
                >
                  <div className="p-2 rounded-full bg-purple-100">
                    <VideoIcon className="w-4 h-4 text-purple-600" />
                  </div>
                  <span className="font-medium text-slate-700">Video</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-md hover:bg-slate-50 text-left transition-colors"
                >
                  <div className="p-2 rounded-full bg-slate-100">
                    <Paperclip className="w-4 h-4 text-slate-600" />
                  </div>
                  <span className="font-medium text-slate-700">Tệp tin</span>
                </button>
              </div>
            )}

            {/* Hidden file inputs */}
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => handleFileSelect(e.target.files)}
              className="hidden"
            />
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              multiple
              onChange={(e) => handleFileSelect(e.target.files)}
              className="hidden"
            />
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={(e) => handleFileSelect(e.target.files)}
              className="hidden"
            />
          </div>

          {/* Send button */}
          <button
            type="button"
            onClick={handleSend}
            disabled={sending || (!input.trim() && selectedFiles.length === 0)}
            className="p-2 rounded-full bg-primary hover:bg-primary-hover text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
