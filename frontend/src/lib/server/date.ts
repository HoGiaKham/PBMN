export function formatDate(
  inputDate: Date | string | number | null,
  pattern = "HH:mm dd/MM/yyyy",
): string {
  if (inputDate === null) return ""
  const date = new Date(inputDate)
  if (isNaN(date.getTime())) return ""

  const pad = (n: number) => n.toString().padStart(2, "0")

  const map: Record<string, string> = {
    dd: pad(date.getDate()),
    MM: pad(date.getMonth() + 1),
    yyyy: date.getFullYear().toString(),
    HH: pad(date.getHours()),
    mm: pad(date.getMinutes()),
    ss: pad(date.getSeconds()),
  }

  return pattern.replace(/dd|MM|yyyy|HH|mm|ss/g, (match) => map[match])
}

export function formatMessageTime(sentAt: string | number | Date): string {
  const date = new Date(sentAt)
  const now = new Date()

  const diffMs = now.getTime() - date.getTime()
  const diffSeconds = Math.floor(diffMs / 1000)
  const diffMinutes = Math.floor(diffSeconds / 60)
  const diffHours = Math.floor(diffMinutes / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffSeconds < 60) {
    return "vừa xong"
  }
  if (diffMinutes < 60) {
    return `${diffMinutes} phút trước`
  }
  if (diffHours < 24) {
    return `${diffHours} giờ trước`
  }
  if (diffDays < 7) {
    return `${diffDays} ngày trước`
  }

  // Nếu muốn hiển thị giờ và ngày cụ thể
  return date.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
}

// Format time for chat messages (Facebook-style: just show HH:mm)
export function formatChatMessageTime(sentAt: string | number | Date): string {
  const date = new Date(sentAt)
  const pad = (n: number) => n.toString().padStart(2, "0")
  
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}
