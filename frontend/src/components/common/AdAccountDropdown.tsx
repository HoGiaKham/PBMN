"use client"
import type { AccountWithAdChannels } from "@/features/account/types"
import clsx from "clsx"
import { LuChevronRight as ChevronRight, LuFolderKanban as FolderKanban } from "react-icons/lu"
import Image from "next/image"
import { useEffect, useMemo, useRef, useState } from "react"
import { MiniPresence } from "@/components/common/animations"

type Props = {
  accounts?: AccountWithAdChannels[]
  selectedAccountId?: string | null
  selectedChannelId?: string | null
  onSelectChannel: (channelId: string, accountId: string) => void
}

export default function AdAccountDropdown({
  accounts,
  selectedAccountId,
  selectedChannelId,
  onSelectChannel,
}: Props) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState("")
  const btnRef = useRef<HTMLButtonElement>(null)
  const popRef = useRef<HTMLDivElement>(null)
  const [activeAccountId, setActiveAccoutId] = useState<string | null>(selectedAccountId ?? null)

  useEffect(() => {
    setActiveAccoutId(selectedAccountId ?? null)
  }, [selectedAccountId, open])

  useEffect(() => {
    function handle(e: MouseEvent) {
      if (
        popRef.current &&
        !popRef.current.contains(e.target as Node) &&
        btnRef.current &&
        !btnRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handle)
    return () => document.removeEventListener("mousedown", handle)
  }, [])

  const selectedAccount = useMemo(() => {
    return accounts?.find((acc) => acc.id === selectedAccountId)
  }, [accounts, selectedAccountId])

  const activeAccount = useMemo(() => {
    return accounts?.find((acc) =>
      !!activeAccountId ? acc.id === activeAccountId : acc.id === selectedAccountId,
    )
  }, [accounts, activeAccountId, selectedAccountId])

  const selectedChannel = useMemo(() => {
    return selectedAccount?.accountAdChannels.find(
      (channel) => channel.adChannel.id === selectedChannelId,
    )
  }, [selectedAccount, selectedChannelId])

  const avatarUrl = useMemo(() => {
    if (!selectedAccount?.providerAccountAvatarUrl) return "/images/avatar-default.png"
    return selectedAccount.providerAccountAvatarUrl
  }, [selectedAccount])

  return (
    <div className="relative inline-block text-left">
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((x) => !x)}
        className="inline-flex items-center gap-3 px-3 rounded-sm border border-line bg-white text-sm hover:bg-gray-50"
      >
        <p className="pr-3 border-r-2 border-line">
          <Image
            src={avatarUrl}
            alt="Facebook Acocunt"
            width={28}
            height={28}
            className="max-w-[28px] max-h-[28px] overflow-hidden rounded border border-line"
          />
        </p>
        {selectedChannel?.adChannel.adProviderId && (
          <div className="truncate min-w-[230px] max-w-[230px] flex items-center gap-2 py-2">
            <p className="border border-gray-300 text-slate-700 p-1.5 rounded-full bg-gray-100">
              <FolderKanban size={14} />
            </p>
            <span className="truncate">
              {selectedChannel?.adChannel.adProviderName} (
              {selectedChannel?.adChannel.adProviderId.replace("act_", "")})
            </span>
          </div>
        )}
        <svg width="14" height="14" viewBox="0 0 20 20" className="opacity-60">
          <path d="M5 7l5 5 5-5" fill="currentColor" />
        </svg>
      </button>

      <MiniPresence isOpen={open}>
        {({ state, onTransitionEnd }) => (
          <div
            ref={popRef}
            onTransitionEnd={onTransitionEnd}
            className={clsx(
              "presence-slide-top absolute z-50 mt-2 w-[900px] max-w-[95vw] rounded-md border border-line shadow bg-white flex flex-col",
              "max-h-[40vh]",
              state === "enter" && "presence-slide-top--enter",
              state === "exit" && "presence-slide-top--exit",
            )}
          >
            <div className="p-3 border-b border-line shrink-0">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Tìm kiếm tài khoản quảng cáo"
                className="w-full px-3 py-2 text-sm border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex overflow-hidden flex-1 min-h-0">
              <div className="w-[45%] flex flex-col bg-primary-bg min-h-0">
                <div className="p-3 border-b border-line shrink-0">
                  <h2 className="font-bold text-sm">Tài khoản của bạn</h2>
                </div>
                <div className="custom-scrollbar flex-1 overflow-y-auto p-3 min-h-0">
                  {accounts?.map((account) => (
                    <button
                      key={account.id}
                      type="button"
                      tabIndex={-1}
                      onClick={() => setActiveAccoutId(account.id)}
                      className={clsx(
                        "p-2 py-2 w-full flex items-center justify-between rounded-md transition-all duration-100 mb-1",
                        account.id === activeAccountId
                          ? "bg-[#283943] text-white"
                          : "text-gray-700",
                      )}
                    >
                      <div className="flex gap-2">
                        <Image
                          alt="account"
                          src={account.providerAccountAvatarUrl || ""}
                          width={40}
                          height={40}
                          className="rounded w-[40px] h-[40px] shrink-0"
                        />
                        <div className="flex-1 text-left min-w-0">
                          <p className="font-semibold text-[0.8rem] truncate">
                            {account.providerAccountName}
                          </p>
                          <span
                            className={clsx(
                              "text-[0.75rem] font-medium leading-tight",
                              account.id === activeAccountId ? "text-white" : "text-slate-500",
                            )}
                          >
                            {account.accountAdChannels.length} tài khoản quảng cáo
                          </span>
                        </div>
                      </div>
                      <ChevronRight
                        size={14}
                        className={clsx(
                          "transition-all duration-100 shrink-0",
                          account.id === activeAccountId ? "opacity-100 text-white" : "opacity-0",
                        )}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div className="shadow-lg flex-1 flex flex-col bg-white min-h-0">
                <div className="p-3 border-b border-line shrink-0">
                  <h2 className="font-bold text-sm">
                    {activeAccount?.accountAdChannels.length || 0} tài khoản quảng cáo
                  </h2>
                </div>
                <div className="custom-scrollbar flex-1 overflow-y-auto p-3 min-h-0">
                  {activeAccount?.accountAdChannels.map((ac) => {
                    const isSelected =
                      selectedChannelId === ac.adChannel?.id || selectedChannelId === ac.adChannelId
                    return (
                      <button
                        key={ac.id}
                        type="button"
                        tabIndex={-1}
                        onClick={() => {
                          onSelectChannel(ac.adChannel.id, ac.accountId)
                          setOpen(false)
                        }}
                        className={clsx(
                          "p-2 flex items-center justify-start w-full text-left rounded-df transition duration-200 hover:bg-primary-bg mb-1",
                          isSelected ? "bg-primary-bg" : "text-gray-700",
                        )}
                      >
                        <p className="bg-white border border-line p-1.5 rounded-full mr-3 shrink-0">
                          <FolderKanban size={14} />
                        </p>
                        <div className="font-medium min-w-0 flex-1">
                          <p className="text-xs font-semibold truncate">
                            {ac.adChannel.adProviderName}
                          </p>
                          <p className="text-[11px] text-gray-600 leading-tight">
                            {ac.adChannel.adProviderId.replace("act_", "")}
                          </p>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </MiniPresence>
    </div>
  )
}
