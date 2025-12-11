"use client"

import { type ReactNode } from "react"
import { usePresence } from "@/hooks/usePresence"

interface MiniPresenceProps {
  isOpen: boolean
  children: (props: {
    state: "enter" | "exit" | "idle"
    onTransitionEnd: React.TransitionEventHandler<HTMLElement>
  }) => ReactNode
  initialOpen?: boolean
}

export function MiniPresence({ isOpen, children, initialOpen }: MiniPresenceProps) {
  const { isMounted, state, handleTransitionEnd } = usePresence(isOpen, { initialOpen })

  if (!isMounted) return null

  return <>{children({ state, onTransitionEnd: handleTransitionEnd })}</>
}
