import { create } from "zustand"

type MessageToast = {
  content: string
  type: "success" | "error" | "info" | "warning"
}[]

type MessageToastStore = {
  message: MessageToast | null
  setMessage: (message: MessageToast) => void
  clearMessage: () => void
}

export const useMessageToastStore = create<MessageToastStore>((set) => ({
  message: [
    { type: "success", content: "[Xóa] Welcome message Mẫu tin nhắn 3 đã bị xóa thành công." },
  ],
  setMessage: (message) => set({ message }),
  clearMessage: () => set({ message: null }),
}))
