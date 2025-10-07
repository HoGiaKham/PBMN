"use client"

import { AnimatePresence, motion } from "framer-motion"
import { Channel } from "@/features/channel/types"
import SearchInput from "@/components/common/form/SearchInput"
import { useMemo, useState } from "react"
import Image from "next/image"
import { GroupChannelChat } from "@/features/group-channel-chat/types/group-channel-chat.type"

interface ChannelDropdownProps {
  open: boolean
  groupChannelChats: GroupChannelChat[]
  currentChannelId: number
  onClose: () => void
  onSelect: (id: number) => void
}

export default function GroupChannelChatDropdown({
  open,
  groupChannelChats,
  currentChannelId,
  onClose,
  onSelect,
}: ChannelDropdownProps) {
  const [query, setQuery] = useState("")

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return groupChannelChats
    return groupChannelChats.filter(
      (ch) =>
        ch.name.toLowerCase().includes(q) ||
        String(ch.id).toLowerCase().includes(q),
    )
  }, [query, groupChannelChats])

  return (
    <AnimatePresence>
      {open && (
        <>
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
                <p className="px-3 py-6 text-center text-sm text-slate-500">Không có kết quả</p>
              ) : (
                filtered.map((ch) => (
                  <div
                    key={ch.id}
                    onClick={() => onSelect(ch.id)}
                    className={`px-4 py-3 cursor-pointer flex items-center gap-3 hover:bg-gray-100 transition ${ch.id === currentChannelId ? "bg-gray-100 font-semibold" : ""
                      }`}
                  >
                    {/* <Image
                      src={`https://graph.facebook.com/v23.0/${ch.providerId}/picture?type=large`}
                      alt={`${ch.id} avatar`}
                      width={34}
                      height={34}
                      className="min-w-[34px] max-h-[34px] rounded"
                    /> */}
                    <div className="flex-1">
                      <div className="text-[0.825rem] font-medium">{ch.name}</div>
                      <div className="text-[0.7rem] text-gray-500 font-medium">ID: {ch.id}</div>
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
