"use client"

import { useOverlayStack } from "@/hooks/useOverlayStack"
import clsx from "clsx"
import { LuPanelRightClose as PanelRightClose } from "react-icons/lu"
import { useCallback, useEffect, useMemo, useRef, useState, useId } from "react"

type RenderFn = () => React.ReactNode

export interface SidePanelAction {
  id: string
  icon: React.ReactNode
  ariaLabel: string
  tooltip?: string
  render?: RenderFn
  remountOnSelect?: boolean
  className?: string
  onClick?: (ctx: {
    close: () => void
    activeActionId: string | null
    setActiveActionId: (id: string | null) => void
    forceRemount: () => void
  }) => void | boolean
}

export interface SidePanelProps {
  isOpen: boolean
  onClose: () => void
  actions?: SidePanelAction[]
  initialActionId?: string | null
  width?: string
  sidebarOnRight?: boolean
  children?: React.ReactNode
  panelDurationMs?: number
  overlayDurationMs?: number
  contentMountDelayMs?: number
}

export default function SidePanel({
  isOpen,
  onClose,
  actions = [],
  initialActionId = null,
  width = "min-w-[65vw] max-w-[65vw]",
  sidebarOnRight = true,
  children,
  panelDurationMs = 700,
  overlayDurationMs = 500,
  contentMountDelayMs = 0,
}: SidePanelProps) {
  const [activeActionId, setActiveActionId] = useState<string | null>(initialActionId)
  const [remountTick, setRemountTick] = useState(0)
  const [canClose, setCanClose] = useState(false)
  const [contentVisible, setContentVisible] = useState(false)

  const originalOverflowRef = useRef<string>("")
  const timers = useRef<number[]>([])

  const sideClass = sidebarOnRight ? "right-0 flex-row" : "left-0 flex-row-reverse"
  const translateClosed = sidebarOnRight ? "translate-x-full" : "-translate-x-full"

  // overlay stack
  const id = useId()
  const { topId, register, unregister } = useOverlayStack()

  useEffect(() => {
    if (isOpen) register(id)
    return () => unregister(id)
  }, [isOpen, id, register, unregister])

  // safe close: chỉ close khi được phép + đang là top-most
  const safeClose = useCallback(() => {
    if (!canClose) return
    if (topId === id) onClose()
  }, [canClose, onClose, topId, id])

  // đồng bộ lại active khi initialActionId thay đổi
  useEffect(() => {
    setActiveActionId(initialActionId ?? null)
  }, [initialActionId])

  // lock scroll & handle content visible
  useEffect(() => {
    timers.current.forEach((id) => clearTimeout(id))
    timers.current = []

    if (isOpen) {
      originalOverflowRef.current = document.body.style.overflow
      document.body.style.overflow = "hidden"

      setCanClose(false)
      timers.current.push(window.setTimeout(() => setCanClose(true), 150))

      if (contentMountDelayMs > 0) {
        setContentVisible(false)
        timers.current.push(window.setTimeout(() => setContentVisible(true), contentMountDelayMs))
      } else {
        setContentVisible(true)
      }

      return () => {
        timers.current.forEach((id) => clearTimeout(id))
        timers.current = []
      }
    } else {
      setCanClose(false)
      timers.current.push(window.setTimeout(() => setContentVisible(false), panelDurationMs))
      timers.current.push(
        window.setTimeout(() => {
          document.body.style.overflow = originalOverflowRef.current
        }, panelDurationMs),
      )
    }
  }, [isOpen, panelDurationMs, contentMountDelayMs])

  // ESC chỉ top-most mới xử lý
  useEffect(() => {
    if (!isOpen || topId !== id) return
    const onEsc = (e: KeyboardEvent) => e.key === "Escape" && safeClose()
    document.addEventListener("keydown", onEsc)
    return () => document.removeEventListener("keydown", onEsc)
  }, [isOpen, safeClose, topId, id])

  const forceRemount = useCallback(() => setRemountTick((t) => t + 1), [])

  const handleActionClick = (a: SidePanelAction) => {
    const handled = a.onClick?.({
      close: safeClose,
      activeActionId,
      setActiveActionId,
      forceRemount,
    })
    if (handled === true) return

    if (a.id === activeActionId) {
      if (a.remountOnSelect) forceRemount()
      return
    }
    setActiveActionId(a.id)
    if (a.remountOnSelect) forceRemount()
  }

  const activeAction = actions.find((a) => a.id === activeActionId)
  const content = activeAction?.render ? activeAction.render() : children
  const contentKey = useMemo(
    () => `${activeActionId ?? "default"}:${remountTick}`,
    [activeActionId, remountTick],
  )

  return (
    <>
      {/* Overlay */}
      <div
        className={clsx(
          "fixed inset-0 bg-black/60 z-[990] transition-opacity",
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none",
        )}
        style={{ transitionDuration: `${overlayDurationMs}ms` }}
        onClick={safeClose}
        aria-hidden
      />

      {/* Panel */}
      <div
        className={clsx(
          `fixed top-0 ${sideClass} z-[991] h-full flex gap-0 transform transition-transform ease-in-out`,
          isOpen ? "translate-x-0" : translateClosed,
          width,
        )}
        style={{
          transitionDuration: `${panelDurationMs}ms`,
          willChange: "transform",
        }}
        role="dialog"
        aria-modal="true"
      >
        {/* Sidebar actions */}
        <div className="p-2 bg-[#031018] border-r border-line flex flex-col gap-2">
          {actions.map((action) => {
            const isActive = action.id === activeActionId
            if (action.id === "close") {
              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={() => handleActionClick(action)}
                  aria-label={action.ariaLabel}
                  title={action.tooltip ?? action.ariaLabel}
                  className={clsx(
                    "w-[42px] h-[38px] flex items-center justify-center rounded transition-colors duration-300 outline-none",
                    "bg-[#D10000] text-white hover:bg-[#B30000]",
                  )}
                >
                  <PanelRightClose size={21} />
                </button>
              )
            }

            return (
              <button
                key={action.id}
                type="button"
                onClick={() => handleActionClick(action)}
                aria-label={action.ariaLabel}
                title={action.tooltip ?? action.ariaLabel}
                className={clsx(
                  "w-[42px] h-[38px] flex items-center justify-center rounded transition-colors duration-300 outline-none",
                  isActive
                    ? "bg-[#344854] text-white"
                    : "bg-transparent text-gray-300 hover:bg-[#344854]",
                  action.className,
                )}
              >
                {action.icon}
              </button>
            )
          })}
        </div>

        {/* Content */}
        <div className="flex-1 bg-white shadow-lg overflow-y-auto h-full overflow-x-hidden custom-scrollbar">
          {contentVisible && <div key={contentKey}>{content}</div>}
        </div>
      </div>
    </>
  )
}
