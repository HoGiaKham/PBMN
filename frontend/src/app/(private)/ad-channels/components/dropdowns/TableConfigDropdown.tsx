"use client"

import { setActiveTableConfig } from "@/features/table-config/services/table-config-service"
import { type TableConfig } from "@/features/table-config/types"
import clsx from "clsx"
import { AnimatePresence, motion } from "framer-motion"
import { useEffect, useMemo, useRef, useState } from "react"
import { useActiveTableConfig } from "../../provider.active-config"
import { useAdChannels } from "../../provider.ad-channels"

type Props = {
  className?: string
  buttonClassName?: string
  label?: string
  /** Gọi sau khi đổi config thành công */
  onChange?: (cfg: TableConfig) => void | Promise<void>
  /** Nếu true thì đóng menu sau khi chọn (mặc định: true) */
  closeAfterSelect?: boolean
}

export default function TableConfigDropdown({
  className,
  buttonClassName,
  label = "Cấu hình",
  onChange,
  closeAfterSelect = true,
}: Props) {
  const { activeConfig, allowedConfigs, loading, error } = useActiveTableConfig()
  const { selectedTab } = useAdChannels()
  const [open, setOpen] = useState(false)
  const [switchingId, setSwitchingId] = useState<number | null>(null)

  const btnRef = useRef<HTMLButtonElement | null>(null)
  const popRef = useRef<HTMLDivElement | null>(null)

  // đóng khi click ra ngoài / ESC
  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      const t = e.target as Node
      if (!btnRef.current?.contains(t) && !popRef.current?.contains(t)) setOpen(false)
    }
    const onEsc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    document.addEventListener("mousedown", onClick)
    document.addEventListener("keydown", onEsc)
    return () => {
      document.removeEventListener("mousedown", onClick)
      document.removeEventListener("keydown", onEsc)
    }
  }, [open])

  const activeName = useMemo(
    () => activeConfig?.name ?? (loading ? "Đang tải…" : "Chưa chọn"),
    [activeConfig, loading],
  )

  const handleSelect = async (cfg: TableConfig) => {
    if (cfg.id === activeConfig?.id || switchingId) {
      if (closeAfterSelect) setOpen(false)
      return
    }
    try {
      setSwitchingId(cfg.id)
      await setActiveTableConfig(cfg.id, selectedTab) // gọi API đổi active
      await onChange?.(cfg) // callback parent (nếu có)
    } catch (e) {
      console.error("setActiveTableConfig failed:", e)
    } finally {
      setSwitchingId(null)
      if (closeAfterSelect) setOpen(false)
    }
  }

  return (
    <div className={clsx("relative inline-block text-left", className)}>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={clsx(
          "inline-flex items-center gap-2 rounded border border-line bg-white px-3 py-2 text-sm hover:bg-gray-50",
          buttonClassName,
        )}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="font-medium text-slate-700">{label}:</span>
        <span className="truncate max-w-[220px]">{activeName}</span>
        <svg width="14" height="14" viewBox="0 0 20 20" className="opacity-60">
          <path d="M5 7l5 5 5-5" fill="currentColor" />
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={popRef}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="absolute right-0 z-[21] mt-2 w-72 rounded-md border border-line bg-white shadow-lg"
            role="listbox"
            aria-label="Chọn cấu hình bảng"
          >
            <div className="max-h-72 overflow-auto p-1">
              {error && <div className="px-3 py-2 text-sm text-red-600">Lỗi tải cấu hình.</div>}
              {!error && allowedConfigs.length === 0 && (
                <div className="px-3 py-2 text-sm text-slate-500">Chưa có cấu hình nào.</div>
              )}
              {allowedConfigs.map((cfg) => {
                const checked = cfg.id === activeConfig?.id
                const pending = switchingId === cfg.id
                return (
                  <label
                    key={cfg.id}
                    className={clsx(
                      "flex cursor-pointer items-center gap-2 rounded px-3 py-2 ",
                      checked ? "bg-primary-bg" : "hover:bg-gray-50",
                      pending && "opacity-60 cursor-wait",
                    )}
                  >
                    <input
                      type="radio"
                      name="table-config-radio"
                      className="h-4 w-4 cursor-pointer"
                      checked={checked}
                      disabled={pending}
                      onChange={() => handleSelect(cfg)}
                    />
                    <span
                      className={clsx(
                        "truncate text-sm",
                        checked ? "text-primary font-medium" : "text-slate-800",
                      )}
                    >
                      {cfg.name}
                    </span>
                  </label>
                )
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
