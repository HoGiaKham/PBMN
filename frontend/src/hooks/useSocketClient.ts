import { AuthenticatedUser } from "@/features/auth/types"
import { useCallback, useEffect, useRef, useState } from "react"
import { io, Socket } from "socket.io-client"

export function useSocketClient(currentUser: AuthenticatedUser | null) {
	const socketRef = useRef<Socket | null>(null)
	const [isConnected, setIsConnected] = useState(false)

	useEffect(() => {
		if (!currentUser) return

		const socket = io(`${process.env.NEXT_PUBLIC_API_BASE_URL}/notification`, {
			query: {
				userId: currentUser.id,
			},
			transports: ['websocket'],
		})

		socketRef.current = socket

		socket.on('connect', () => {
			setIsConnected(true)
		})

		socket.on('disconnect', () => {
			setIsConnected(false)
		})

		return () => {
			socket.disconnect()
		}
	}, [currentUser])

	const joinGroup = useCallback((groupId: string) => {
		socketRef.current?.emit('join', groupId)
	}, [])

	const leaveGroup = useCallback((groupId: string) => {
		socketRef.current?.emit('leave', groupId)
	}, [])

	return {
		socket: socketRef.current,
		joinGroup,
		leaveGroup,
		isConnected,
	}
}
