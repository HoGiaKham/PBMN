"use client"

import { useSocket } from "@/context/SocketContext"
import { type GetNotificationsDto } from "@/features/notification/dto/get-notifications.dto"
import { markNotificationRead } from "@/features/notification/services/notification-service"
import type { NotificationStatus } from "@/features/notification/types"
import type { Notification } from "@/features/notification/types/notification.type"
import { useNotificationsQuery } from "@/hooks/queries/useNotificationsQuery"
import { formatMessageTime } from "@/lib/server"
import clsx from "clsx"
import {
  LuBan as Ban,
  LuBell as Bell,
  LuCheckCheck as CheckCheck,
  LuCircleCheckBig as CircleCheckBig,
  LuInfo as Info,
  LuLoader as Loader,
  LuX as X,
} from "react-icons/lu"
import Link from "next/link"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import SearchInput from "../common/form/SearchInput"
import { createPortal } from "react-dom"
import { MiniPresence } from "@/components/common/animations/MiniPresence"

type NotificationDropdownProps = {
  showAlert?: boolean
}

type TabKey = "all" | "processing" | "resolved"

export default function AppNotification({ showAlert }: NotificationDropdownProps) {
  const { socket, isConnected } = useSocket()

  const refetchingRef = useRef(false)
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<TabKey>("all")
  const [shouldRefetch, setShouldRefetch] = useState<boolean>(false)

  const [params, setParams] = useState<Partial<GetNotificationsDto>>({
    page: 1,
    limit: 50,
    search: "",
  })

  const { data, isLoading, isError, refetch, isFetching } = useNotificationsQuery(params)

  const items = useMemo(() => data?.data ?? [], [data?.data])

  const hasUnread = useMemo(() => items.some((n: any) => !n.isRead), [items])

  const handleToggleOpen = useCallback(() => setOpen((prev) => !prev), [])
  const handleClose = useCallback(() => setOpen(false), [])

  const handleSearchSubmit = useCallback((value: string) => {
    setParams((p) => ({ ...p, page: 1, search: value }))
  }, [])

  useEffect(() => {
    if (!isConnected || !socket) return

    const handleMessage = () => {
      setShouldRefetch(true)
    }

    socket.on("notify", handleMessage)
    return () => {
      socket.off("notify", handleMessage)
    }
  }, [socket, isConnected])

  useEffect(() => {
    if (!open) return
    if (!shouldRefetch) return
    if (isFetching) return
    if (refetchingRef.current) return

    refetchingRef.current = true
    Promise.resolve(refetch())
      .catch(() => { })
      .finally(() => {
        refetchingRef.current = false
        setShouldRefetch(false)
      })
  }, [open, shouldRefetch, isFetching, refetch])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  useEffect(() => {
    if (!open) return
    const original = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = original
    }
  }, [open])

  const firstFocusableRef = useRef<HTMLButtonElement | null>(null)
  useEffect(() => {
    if (open) firstFocusableRef.current?.focus()
  }, [open])

  const handleMarkRead = useCallback(
    async (id: string, isRead: boolean) => {
      try {
        await markNotificationRead(id, { isRead: isRead })
        refetch()
      } catch (e) {
        console.log(e)
      }
    },
    [refetch],
  )

  const processingItems = useMemo(
    () => items.filter((n: Notification) => n.status === "processing"),
    [items],
  )

  const resolvedItems = useMemo(
    () => items.filter((n: Notification) => n.status !== "processing"),
    [items],
  )

  const activeList = useMemo(() => {
    if (tab === "processing") return processingItems
    if (tab === "resolved") return resolvedItems
    return items
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, items])

  return (
    <div className="relative">
      <button
        onClick={handleToggleOpen}
        className={clsx(
          "relative w-[38px] h-[38px] rounded-df flex bg-slate-100 items-center justify-center text-slate-700",
          "hover:bg-slate-100 transition-colors duration-200",
        )}
        aria-label="Notifications"
      >
        <Bell size={21} />
        {(showAlert || hasUnread) && (
          <span className="absolute top-0 right-0 w-[12px] h-[12px]">
            <span className="absolute left-1/2 top-1/2 -translate-1/2 inline-flex h-full w-full rounded-full bg-red-500 opacity-75 animate-ping"></span>
            <span className="absolute left-1/2 top-1/2 -translate-1/2 inline-flex rounded-full h-[9px] w-[9px] bg-red-600"></span>
          </span>
        )}
      </button>
      {typeof document !== "undefined" &&
        createPortal(
          <>
            {/* Overlay - tách riêng để luôn có fade-in */}
            <MiniPresence isOpen={open}>
              {({ state, onTransitionEnd }) => (
                <div
                  className={clsx(
                    "presence-fade motion-item fixed inset-0 bg-black z-[1000] cursor-pointer",
                    {
                      "presence-fade--enter": state === "enter",
                      "presence-fade--exit": state === "exit",
                    },
                  )}
                  style={{ opacity: state === "enter" ? 0.4 : 0 }}
                  onTransitionEnd={onTransitionEnd}
                  onClick={() => setOpen(false)}
                />
              )}
            </MiniPresence>

            {/* Panel */}
            <MiniPresence isOpen={open} initialOpen={false}>
              {({ state, onTransitionEnd }) => (
                <aside
                  className={clsx(
                    "presence-slide-right motion-item fixed top-0 right-0 h-full max-w-[500px] w-full bg-white border-l border-line shadow-xl z-[1001] flex flex-col",
                    {
                      "presence-slide-right--enter": state === "enter",
                      "presence-slide-right--exit": state === "exit",
                    },
                  )}
                  onTransitionEnd={onTransitionEnd}
                  role="dialog"
                  aria-modal="true"
                >
                  {/* Header */}
                  <div className="sticky top-0 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/60 pt-3">
                    <div className="flex items-center justify-between gap-2 px-3 pt-1 pb-3">
                      <div className="flex items-center gap-2">
                        <Link
                          href={"/notification"}
                          className="flex items-center gap-3 hover:text-slate-950 text-slate-800"
                        >
                          <span className="font-semibold text-lg leading-none">Thông báo</span>
                        </Link>
                        {isFetching && (
                          <span className="text-xs text-gray-500 font-medium">Đang tải...</span>
                        )}
                      </div>
                      <button
                        ref={firstFocusableRef}
                        type="button"
                        onClick={handleClose}
                        className="outline-none"
                        aria-label="Đóng"
                      >
                        <X size={22} className="text-gray-500 bg-white" />
                      </button>
                    </div>

                    {/* Tabs */}
                    <div className="mt-3 flex border-b border-line px-3">
                      <TabButton
                        active={tab === "all"}
                        onClick={() => setTab("all")}
                        label="Tất cả"
                        count={items.length}
                      />
                      <TabButton
                        active={tab === "processing"}
                        onClick={() => setTab("processing")}
                        label="Đang xử lý"
                        count={processingItems.length}
                      />
                      <TabButton
                        active={tab === "resolved"}
                        onClick={() => setTab("resolved")}
                        label="Đã xử lý"
                        count={resolvedItems.length}
                      />
                    </div>

                    {/* Search */}
                    <div className="px-3 py-4 border-b border-line">
                      <SearchInput
                        onSubmit={(value) => handleSearchSubmit(value)}
                        placeholder="Tìm kiếm thông báo..."
                        className="shadow-none"
                      />
                    </div>
                  </div>

                  {/* List */}
                  <ul className="max-h-[calc(100dvh-172px)] overflow-y-auto custom-scrollbar">
                    {isLoading && (
                      <li className="px-4 py-6 text-sm text-gray-500 font-medium text-center">
                        Đang tải danh sách...
                      </li>
                    )}

                    {isError && !isLoading && (
                      <li className="px-4 py-3 text-sm text-red-600">
                        Có lỗi khi tải thông báo.
                        <button
                          type="button"
                          onClick={() => refetch()}
                          className="ml-2 text-blue-600 underline"
                        >
                          Thử lại
                        </button>
                      </li>
                    )}

                    {!isLoading && !isError && activeList.length === 0 && (
                      <li className="px-4 py-6 text-sm text-gray-500 font-medium text-center">
                        {tab === "processing"
                          ? "Không có thông báo đang xử lý."
                          : tab === "all"
                            ? "Không có thông báo"
                            : "Không có thông báo đã xử lý."}
                      </li>
                    )}

                    {!isLoading &&
                      !isError &&
                      activeList.map((n: Notification) => (
                        <li
                          key={n.id}
                          className="px-4 pt-4 pb-3 text-sm border-b border-line cursor-pointer hover:bg-gray-50 group relative"
                        >
                          <div className="flex items-start gap-4">
                            <NotificationIcon status={n.status} />
                            <div className="relative top-[-4px] flex-1 min-w-0">
                              <div
                                className={clsx(
                                  "flex items-start justify-between gap-6 text-[0.9rem] font-semibold",
                                  n.isRead ? "text-gray-600" : "text-gray-900",
                                )}
                              >
                                <span className="leading-6">{n.title}</span>
                                <div className="h-6 flex items-center justify-center">
                                  {!n.isRead && (
                                    <span className="relative w-[12px] h-[12px] min-w-[12px] min-h-[12px]">
                                      <span className="absolute left-1/2 top-1/2 -translate-1/2 inline-flex h-full w-full rounded-full bg-primary/60 opacity-75 animate-ping"></span>
                                      <span className="absolute left-1/2 top-1/2 -translate-1/2 inline-flex rounded-full h-[8px] w-[8px] bg-primary"></span>
                                    </span>
                                  )}
                                </div>
                              </div>
                              <p
                                className={clsx(
                                  "mt-1 text-[0.8rem] line-clamp-2",
                                  n.isRead ? "text-gray-500" : "text-gray-700",
                                )}
                              >
                                {n.content}
                              </p>
                              <div className="mt-2 flex items-center gap-5">
                                <p className="text-xs font-medium text-gray-500 shrink-0">
                                  {formatMessageTime(n.createdAt)}
                                </p>
                                {!n.isRead && n.userId && (
                                  <button
                                    type="button"
                                    onClick={() => handleMarkRead(n.id, true)}
                                    className="group-hover:opacity-100 hover:text-primary flex items-center gap-1 opacity-0 transition text-xs text-gray-500 font-medium"
                                  >
                                    <CheckCheck size={14} />
                                    Đánh dấu đã xem
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </li>
                      ))}
                  </ul>
                </aside>
              )}
            </MiniPresence>
          </>,
          document.body,
        )}
    </div>
  )
}

/* ---------------- UI helpers ---------------- */

type TabButtonProps = {
  active: boolean
  onClick: () => void
  label: string
  count?: number
}

function TabButton({ active, onClick, label, count }: TabButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        "relative flex items-center px-4 py-2 !outline-none rounded-t-lg border-x border-t -mb-px transition duration-150",
        active
          ? "text-primary border-line bg-white"
          : "text-slate-600 border-transparent hover:text-slate-900",
      )}
      aria-current={active ? "page" : undefined}
    >
      <span className="align-middle tracking-[-0.25px] font-medium text-[0.9rem]">{label}</span>
      {typeof count === "number" && (
        <span
          className={clsx(
            "ml-3 inline-flex items-center justify-center min-w-[22px] h-[18px] px-2 rounded-full text-[11px] font-semibold leading-none",
            active ? "bg-primary text-white" : "bg-gray-200 text-gray-700",
          )}
        >
          <span className="-mb-px">{count}</span>
        </span>
      )}
    </button>
  )
}

type NotificationIconProps = { status: NotificationStatus }

const NotificationIcon = ({ status }: NotificationIconProps) => {
  const baseWrapper = "w-[34px] h-[34px] rounded-sm flex items-center justify-center shadow-lg"
  switch (status) {
    case "success":
      return (
        <div className={clsx(baseWrapper, "bg-success-bg")}>
          <CircleCheckBig size={18} className="text-success" />
        </div>
      )
    case "failed":
      return (
        <div className={clsx(baseWrapper, "bg-danger-bg")}>
          <Ban size={18} className="text-danger" />
        </div>
      )
    case "processing":
      return (
        <div className={clsx(baseWrapper, "bg-info-bg")}>
          <Loader
            size={18}
            className="text-info animate-spin"
            style={{ animationDuration: "4s" }}
          />
        </div>
      )
    default:
      return (
        <div className={clsx(baseWrapper, "bg-primary-bg")}>
          <Info size={18} className="text-primary" />
        </div>
      )
  }
}
