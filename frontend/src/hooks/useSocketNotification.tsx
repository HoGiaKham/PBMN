import { ToastMessage } from "@/components/common/ToastMessage"
import { NotificationPayload } from "@/features/notification/types"
import { useEffect } from "react"
import { toast } from "sonner"

export function useSocketNotification(socket: any) {
  useEffect(() => {
    if (!socket) return

    const handleMessage = (data: NotificationPayload) => {
      toast.custom(
        (id) => (
          <ToastMessage
            id={id}
            status={data.status}
            type={data.type}
            title={data.title}
            content={data.content}
          />
        ),
        { id: data.id },
      )
    }

    socket.on("notify", handleMessage)
    return () => socket.off("notify", handleMessage)
  }, [socket])
}
