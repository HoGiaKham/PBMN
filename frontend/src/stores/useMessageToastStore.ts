// src/store/useUserStore.ts
import { create } from 'zustand'

type MessageToast = {
	messages: [
		{ content: string, type: 'success' | 'error' | 'info' | 'warning' }
	]
}

type MessageToastStore = {
	message: MessageToast | null
	setMessage: (message: MessageToast) => void
	clearMessage: () => void
}

export const useMessageToastStore = create<MessageToastStore>((set) => ({
	message: null,
	setMessage: (message) => set({ message }),
	clearMessage: () => set({ message: null }),
}))
