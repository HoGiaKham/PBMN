'use client'

import { useAuthStore } from '@/features/auth/stores/useAuthStore'
import { useChatListener } from '@/hooks/useChatListener'
import { useSocketClient } from '@/hooks/useSocketClient'
import { Info, Send, Smile } from 'lucide-react'
import { use, useState } from 'react'

interface Message {
	id: number
	conversationId: string
	content: string
	sender: 'me' | 'other'
	timestamp: string
}

interface Conversation {
	id: string
	name: string
	lastMessage: string
	updatedAt: string
}

const mockConversations: Conversation[] = [
	{ id: '1', name: 'Nguyễn Văn A', lastMessage: 'Hẹn gặp nhé', updatedAt: '10:15' },
	{ id: '2', name: 'Demo Page', lastMessage: 'Cần hỗ trợ gì?', updatedAt: '9:50' },
]

export default function ChatPage({ params }: { params: Promise<{ id: string }> }) {
	const { id } = use(params)
	const [selectedId, setSelectedId] = useState<string>(id)
	const [input, setInput] = useState('')
	const [messages, setMessages] = useState<Message[]>([])
	const { currentUser } = useAuthStore()
	const { socket, joinGroup } = useSocketClient(currentUser)

	const selectedConversation = mockConversations.find((c) => c.id === selectedId)

	const selectedMessages = messages.filter(msg => msg.conversationId === selectedId)

	// Lắng nghe tin nhắn theo group
	useChatListener(selectedId, (incomingMsg) => {
		setMessages(prev => [...prev, incomingMsg])
	})

	const handleSend = () => {
		if (!input.trim() || !socket || !selectedId) return

		const msg: Message = {
			id: Date.now(),
			conversationId: selectedId,
			content: input,
			sender: 'me',
			timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
		}

		// Gửi qua socket
		socket.emit('chat-message', msg)

		// Hiển thị tạm thời
		setMessages(prev => [...prev, msg])
		setInput('')
	}

	return (
		<div className="h-[calc(100vh-var(--header-height))] w-full grid grid-cols-[280px_1fr_300px] text-sm">
			{/* Sidebar - Conversation List */}
			<aside className="border-r border-line flex flex-col bg-gray-50">
				<div className="p-4 font-bold text-lg border-b border-line">Tin nhắn</div>
				<div className="flex-1 overflow-y-auto">
					{mockConversations.map((conv) => (
						<div
							key={conv.id}
							onClick={() => setSelectedId(conv.id)}
							className={`p-3 cursor-pointer hover:bg-gray-100 ${conv.id === selectedId ? 'bg-gray-200 font-semibold' : ''
								}`}
						>
							<div>{conv.name}</div>
							<div className="text-xs text-gray-500 truncate">{conv.lastMessage}</div>
						</div>
					))}
				</div>
			</aside>

			{/* Main Chat */}
			<main className="flex flex-col">
				{/* Header */}
				<div className="p-4 border-b border-line flex justify-between items-center">
					<div className="font-semibold">{selectedConversation?.name}</div>
					<Info className="w-5 h-5 text-gray-500" />
				</div>

				{/* Messages */}
				<div className="flex-1 p-4 overflow-y-auto space-y-2 bg-white">
					{selectedMessages.map((msg) => (
						<div key={msg.id} className={`flex ${msg.sender === 'me' ? 'justify-end' : 'justify-start'}`}>
							<div
								className={`px-4 py-2 rounded-lg max-w-[70%] ${msg.sender === 'me'
										? 'bg-blue-500 text-white rounded-br-none'
										: 'bg-gray-200 text-gray-900 rounded-bl-none'
									}`}
							>
								{msg.content}
								<div className="text-[10px] text-gray-400 mt-1 text-right">{msg.timestamp}</div>
							</div>
						</div>
					))}
				</div>

				{/* Input */}
				<div className="p-6 border-t border-line flex items-center gap-2 bg-white">
					<Smile className="text-gray-500" />
					<input
						value={input}
						onChange={(e) => setInput(e.target.value)}
						onKeyDown={(e) => e.key === 'Enter' && handleSend()}
						placeholder="Nhập tin nhắn..."
						className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring focus:border-blue-300"
					/>
					<button
						onClick={handleSend}
						className="bg-blue-500 hover:bg-blue-600 text-white p-2 rounded-lg"
					>
						<Send className="w-4 h-4" />
					</button>
				</div>
			</main>

			{/* Right Panel - Info */}
			<aside className="border-l border-line p-4 bg-gray-50">
				<h3 className="font-semibold text-lg mb-2">Thông tin</h3>
				{selectedConversation ? (
					<div className="space-y-2">
						<p><strong>ID:</strong> {selectedConversation.id}</p>
						<p><strong>Tên:</strong> {selectedConversation.name}</p>
						<p><strong>Cập nhật:</strong> {selectedConversation.updatedAt}</p>
					</div>
				) : (
					<p className="text-gray-500">Chưa chọn hội thoại.</p>
				)}
			</aside>
		</div>
	)
}
