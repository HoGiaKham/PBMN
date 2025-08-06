import { useEffect } from 'react'
import { useSocketClient } from './useSocketClient'
import { useAuthStore } from '@/features/auth/stores/useAuthStore'

export function useChatListener(conversationId: string, onMessage: (msg: any) => void) {
	const { currentUser } = useAuthStore()
	const { socket, joinGroup, leaveGroup } = useSocketClient(currentUser)

	useEffect(() => {
		if (!conversationId || !socket) return

		// Join group
		joinGroup(conversationId)

		// Lắng nghe message
		const handleMessage = (msg: any) => {
			if (msg.conversationId === conversationId) {
				onMessage(msg)
			}
		}

		socket.on('chat-message', handleMessage)

		// Cleanup
		return () => {
			socket.off('chat-message', handleMessage)
			leaveGroup(conversationId)
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [conversationId, socket])
}
