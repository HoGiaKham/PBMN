import { useEffect, useCallback } from "react"
import { Socket } from "socket.io-client"

export type FacebookSyncStatus = "PENDING" | "SYNCING" | "SUCCESS" | "FAILED"

export interface FacebookSyncStatusUpdate {
  channelId: number
  pageId: string
  syncStatus: FacebookSyncStatus
  syncMessage: string
  lastSyncedAt?: Date | string
}

export interface FacebookWebhookStatusUpdate {
  channelId: number
  pageId: string
  webhookStatus: string
}

export interface UseFacebookSyncStatusOptions {
  socket: Socket | null
  onSyncStatusUpdate?: (update: FacebookSyncStatusUpdate) => void
  onWebhookStatusUpdate?: (update: FacebookWebhookStatusUpdate) => void
}

/**
 * Hook to listen for real-time Facebook page sync and webhook status updates via WebSocket
 * 
 * @param options - Configuration options
 * @param options.socket - Socket.IO client instance from SocketContext
 * @param options.onSyncStatusUpdate - Callback when sync status update is received
 * @param options.onWebhookStatusUpdate - Callback when webhook status update is received
 * 
 * @example
 * const { socket } = useSocket()
 * useFacebookSyncStatus({
 *   socket,
 *   onSyncStatusUpdate: (update) => {
 *     console.log(`Page ${update.pageId} sync status: ${update.syncStatus}`)
 *   },
 *   onWebhookStatusUpdate: (update) => {
 *     console.log(`Page ${update.pageId} webhook status: ${update.webhookStatus}`)
 *   }
 * })
 */
export function useFacebookSyncStatus({
  socket,
  onSyncStatusUpdate,
  onWebhookStatusUpdate,
}: UseFacebookSyncStatusOptions) {
  // Memoize callbacks to avoid re-subscribing on every render
  const handleSyncStatusUpdate = useCallback(
    (data: FacebookSyncStatusUpdate) => {
      if (onSyncStatusUpdate) {
        onSyncStatusUpdate(data)
      }
    },
    [onSyncStatusUpdate],
  )

  const handleWebhookStatusUpdate = useCallback(
    (data: FacebookWebhookStatusUpdate) => {
      if (onWebhookStatusUpdate) {
        onWebhookStatusUpdate(data)
      }
    },
    [onWebhookStatusUpdate],
  )

  useEffect(() => {
    if (!socket) return

    // Subscribe to facebook events
    socket.on("facebook:sync-status", handleSyncStatusUpdate)
    socket.on("facebook:webhook-status", handleWebhookStatusUpdate)

    // Cleanup: unsubscribe when component unmounts or socket changes
    return () => {
      socket.off("facebook:sync-status", handleSyncStatusUpdate)
      socket.off("facebook:webhook-status", handleWebhookStatusUpdate)
    }
  }, [socket, handleSyncStatusUpdate, handleWebhookStatusUpdate])
}

