"use client"

import clsx from "clsx"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"

type RenderFn = () => React.ReactNode

export interface SidePanelAction {
  id: string
  icon: React.ReactNode
  ariaLabel: string
  tooltip?: string
  render?: RenderFn
  remountOnSelect?: boolean
  /** Nếu truyền className thì nút sẽ dùng nguyên class này (ví dụ nút Close màu đỏ) */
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
  width = "65vw",
  sidebarOnRight = true,
  children,
  panelDurationMs = 700,
  overlayDurationMs = 500,
  contentMountDelayMs = 0,
}: SidePanelProps) {
  const [activeActionId, setActiveActionId] = useState<string | null>(initialActionId)
  const [remountTick, setRemountTick] = useState(0)

  // chống double-click đóng ngay
  const [canClose, setCanClose] = useState(false)

  // hiển thị content suốt animation đóng; chỉ ẩn sau khi panel trượt xong
  const [contentVisible, setContentVisible] = useState(false)

  const originalOverflowRef = useRef<string>("")
  const timers = useRef<number[]>([])

  const sideClass = sidebarOnRight ? "right-0 flex-row" : "left-0 flex-row-reverse"
  const translateClosed = sidebarOnRight ? "translate-x-full" : "-translate-x-full"

  // đồng bộ lại active khi initialActionId thay đổi
  useEffect(() => {
    setActiveActionId(initialActionId ?? null)
  }, [initialActionId])

  const safeClose = useCallback(() => {
    if (!canClose) return
    onClose()
  }, [canClose, onClose])

  // Lock scroll, guard, và điều khiển contentVisible đúng thời điểm
  useEffect(() => {
    // clear timers cũ
    timers.current.forEach((id) => clearTimeout(id))
    timers.current = []

    if (isOpen) {
      // Lock body scroll
      originalOverflowRef.current = document.body.style.overflow
      document.body.style.overflow = "hidden"

      // cho phép close sau một nhịp ngắn (tránh click đúp)
      setCanClose(false)
      timers.current.push(window.setTimeout(() => setCanClose(true), 150))

      // HIỂN THỊ CONTENT khi mở (có thể trễ nếu muốn)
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
      // KHI ĐÓNG: giữ contentVisible = true cho tới khi slide-out kết thúc
      setCanClose(false)

      // Ẩn content sau khi animation panel hoàn tất
      timers.current.push(window.setTimeout(() => setContentVisible(false), panelDurationMs))

      // trả scroll sau khi panel trượt xong
      timers.current.push(
        window.setTimeout(() => {
          document.body.style.overflow = originalOverflowRef.current
        }, panelDurationMs),
      )
    }
  }, [isOpen, panelDurationMs, contentMountDelayMs])

  // ESC để đóng
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => e.key === "Escape" && safeClose()
    document.addEventListener("keydown", onEsc)
    return () => document.removeEventListener("keydown", onEsc)
  }, [safeClose])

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

  // class chung cho NÚT ACTION (không cần set riêng từng nút)
  const btnBase =
    "w-[42px] h-[38px] flex items-center justify-center rounded transition-colors duration-300"
  const btnActive = "bg-[#344854] text-white"
  const btnInactive = "bg-[#2A3A44] text-gray-300 hover:bg-[#344854]"

  return (
    <>
      {/* Overlay luôn render; opacity animate bằng CSS */}
      <div
        className={clsx(
          "fixed inset-0 bg-black/60 z-[1000] transition-opacity",
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none",
        )}
        style={{ transitionDuration: `${overlayDurationMs}ms` }}
        onClick={safeClose}
        aria-hidden
      />

      {/* Panel container luôn render; slide bằng CSS transform */}
      <div
        className={clsx(
          `fixed top-0 ${sideClass} z-[1001] h-full flex gap-0 transform transition-transform ease-in-out`,
          isOpen ? "translate-x-0" : translateClosed,
        )}
        style={{
          maxWidth: width,
          minWidth: width,
          transitionDuration: `${panelDurationMs}ms`,
          willChange: "transform",
        }}
        role="dialog"
        aria-modal="true"
      >
        {/* Sidebar actions */}
        <div className="p-2 bg-[#1C2B33] border-r border-line flex flex-col gap-2">
          {actions.map((action: SidePanelAction) => {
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
                    "w-[42px] h-[38px] flex items-center justify-center rounded transition-colors duration-300",
                    "bg-[#D10000] text-white hover:bg-[#B30000]",
                  )}
                >
                  {action.icon}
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
                  "w-[42px] h-[38px] flex items-center justify-center rounded transition-colors duration-300",
                  isActive
                    ? "bg-[#344854] text-white"
                    : "bg-transparent text-gray-300 hover:bg-[#344854]",
                )}
              >
                {action.icon}
              </button>
            )
          })}
        </div>

        {/* Content: CHỈ ẨN khi panel đã trượt ra khỏi giao diện hoàn toàn */}
        <div className="flex-1 bg-white shadow-lg overflow-y-auto h-full overflow-x-hidden custom-scrollbar">
          {contentVisible && <div key={contentKey}>{content}</div>}
        </div>
      </div>
    </>
  )
}
