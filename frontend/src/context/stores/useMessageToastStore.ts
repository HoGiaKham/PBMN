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
  message: [],
  setMessage: (message) => set({ message }),
  clearMessage: () => set({ message: null }),
}))
