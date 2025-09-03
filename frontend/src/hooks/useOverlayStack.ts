// useOverlayStack.ts
import { create } from "zustand"

interface OverlayStackState {
  stack: string[]
  topId: string | null
  register: (id: string) => void
  unregister: (id: string) => void
}

export const useOverlayStack = create<OverlayStackState>((set) => ({
  stack: [],
  topId: null,
  register: (id) =>
    set((state) => {
      const newStack = [...state.stack, id]
      return { stack: newStack, topId: newStack[newStack.length - 1] }
    }),
  unregister: (id) =>
    set((state) => {
      const newStack = state.stack.filter((x) => x !== id)
      return { stack: newStack, topId: newStack[newStack.length - 1] ?? null }
    }),
}))
