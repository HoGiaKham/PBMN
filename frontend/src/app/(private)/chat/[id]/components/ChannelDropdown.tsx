"use client"

import { AnimatePresence, motion } from "framer-motion"
import { Channel } from "@/features/channel/types"
import SearchInput from "@/components/common/form/SearchInput"
import { useMemo, useState } from "react"

interface ChannelDropdownProps {
  open: boolean
  channels: Channel[]
  currentChannelId: number
  onClose: () => void
  onSelect: (id: number) => void
}

export default function ChannelDropdown({
  open,
  channels,
  currentChannelId,
  onClose,
  onSelect,
}: ChannelDropdownProps) {
  const [query, setQuery] = useState("")

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return channels
    return channels.filter(
      (ch) =>
        ch.providerName.toLowerCase().includes(q) ||
        String(ch.providerId).toLowerCase().includes(q),
    )
  }, [query, channels])

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Overlay */}
          <motion.div
            className="fixed inset-0 bg-black/60 z-[1000]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
          />

          {/* Dropdown panel */}
          <motion.div
            className="absolute left-0 mt-2 ml-3 z-[1001] min-w-[600px] bg-white rounded-md shadow-xl border border-line"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
          >
            {/* Search Input */}
            <div className="p-2 border-b border-line">
              <SearchInput
                placeholder="Tìm kiếm kênh..."
                className="w-full shadow-none"
                onChange={(val) => setQuery(val)}
              />
            </div>

            {/* List */}
            <div className="overflow-y-auto custom-scrollbar max-h-[400px] p-1">
              {filtered.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-slate-500">
                  Không có kết quả
                </p>
              ) : (
                filtered.map((ch) => (
                  <div
                    key={ch.id}
                    onClick={() => onSelect(ch.id)}
                    className={`px-4 py-3 cursor-pointer hover:bg-gray-100 transition ${
                      ch.id === currentChannelId ? "bg-gray-100 font-semibold" : ""
                    }`}
                  >
                    <div className="text-[0.85rem] font-medium mb-1">
                      {ch.providerName}
                    </div>
                    <div className="text-[0.777rem] text-gray-500 font-medium">
                      {ch.providerId}
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
