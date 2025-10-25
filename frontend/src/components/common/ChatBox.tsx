"use client"

import { useState } from "react"
import { LuSend as Send, LuSmile as Smile } from "react-icons/lu"
import Image from "next/image"

interface Conversation {
  id: string
  name: string
  avatarUrl?: string
  lastMessage: string
  updatedAt: string
}

interface Message {
  id: number
  conversationId: string
  content: string
  sender: "me" | "other"
  timestamp: string
}

const mockConversations: Conversation[] = [
  {
    id: "1",
    name: "Thanh Nhân",
    avatarUrl: "https://i.pravatar.cc/40?u=1",
    lastMessage: "Ok nhé!",
    updatedAt: "10:03",
  },
  {
    id: "2",
    name: "DemoApp Page",
    avatarUrl: "https://i.pravatar.cc/40?u=2",
    lastMessage: "Bạn cần hỗ trợ gì?",
    updatedAt: "09:47",
  },
]

const initialMessages: Message[] = [
  {
    id: 1,
    conversationId: "1",
    content: "Hello!",
    sender: "other",
    timestamp: "10:00",
  },
  {
    id: 2,
    conversationId: "1",
    content: "Hi, có gì cần giúp?",
    sender: "me",
    timestamp: "10:01",
  },
]

export default function MessengerLayout() {
  const [conversations] = useState<Conversation[]>(mockConversations)
  const [selectedId, setSelectedId] = useState<string>("1")
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [input, setInput] = useState("")

  const selectedMessages = messages.filter((msg) => msg.conversationId === selectedId)
  const selectedConversation = conversations.find((c) => c.id === selectedId)

  const handleSend = () => {
    if (!input.trim()) return
    const newMsg: Message = {
      id: Date.now(),
      conversationId: selectedId,
      content: input,
      sender: "me",
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    }
    setMessages((prev) => [...prev, newMsg])
    setInput("")
  }

  return (
    <div className="h-screen w-full flex bg-white border">
      {/* Sidebar */}
      <aside className="w-[280px] border-r h-full flex flex-col">
        <div className="p-4 font-bold text-lg border-b">Tin nhắn</div>
        <div className="flex-1 overflow-y-auto">
          {conversations.map((conv) => (
            <div
              key={conv.id}
              onClick={() => setSelectedId(conv.id)}
              className={`flex items-center gap-3 p-3 cursor-pointer hover:bg-gray-100 ${
                conv.id === selectedId ? "bg-gray-100 font-semibold" : ""
              }`}
            >
              <Image
                src={conv.avatarUrl || ""}
                alt={conv.name}
                width={40}
                height={40}
                className="rounded-full object-cover"
              />
              <div className="flex flex-col flex-1">
                <div className="flex justify-between text-sm">
                  <span>{conv.name}</span>
                  <span className="text-gray-400 text-xs">{conv.updatedAt}</span>
                </div>
                <div className="text-gray-500 text-xs truncate">{conv.lastMessage}</div>
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* Chat area */}
      <main className="flex-1 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b flex items-center gap-3">
          {selectedConversation && (
            <>
              <Image
                src={selectedConversation.avatarUrl || ""}
                alt={selectedConversation.name}
                className="w-10 h-10 rounded-full object-cover"
              />
              <div className="font-semibold">{selectedConversation.name}</div>
            </>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 p-4 overflow-y-auto space-y-2">
          {selectedMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender === "me" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`px-4 py-2 rounded-lg text-sm max-w-[70%] ${
                  msg.sender === "me"
                    ? "bg-blue-500 text-white rounded-br-none"
                    : "bg-gray-200 text-gray-900 rounded-bl-none"
                }`}
              >
                {msg.content}
                <div className="text-[10px] text-gray-400 mt-1 text-right">{msg.timestamp}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Input */}
        <div className="p-3 border-t flex items-center gap-2">
          <button className="text-gray-500 hover:text-gray-700">
            <Smile className="w-5 h-5" />
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="Nhập tin nhắn..."
            className="flex-1 px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring focus:border-blue-300"
          />
          <button
            onClick={handleSend}
            className="bg-blue-500 hover:bg-blue-600 text-white p-2 rounded-lg"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </main>
    </div>
  )
}
