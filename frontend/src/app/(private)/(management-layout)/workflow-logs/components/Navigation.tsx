"use client"

import Link from "next/link"
import React from "react"
import { usePathname } from "next/navigation"

type NavItem = { href: string; label: string }

const NAV_ITEMS: NavItem[] = [
  { href: "/workflow-logs/batches", label: "Lịch sử" },
  { href: "/workflow-logs/runs", label: "Lịch sử chạy" },
  { href: "/workflow-logs/accounts", label: "Lịch sử tài khoản" },
  { href: "/workflow-logs/accounts/action-events", label: "Lịch sử thay đổi quảng cáo" },
  { href: "/workflow-logs/accounts/ad-events", label: "Lịch sử thao tác quảng cáo" },
]

export default function Navigation() {
  const pathname = usePathname()

  // Các item phù hợp (bằng hoặc là prefix của path hiện tại)
  const matched = NAV_ITEMS.filter(
    (i) => pathname === i.href || pathname.startsWith(i.href + "/"),
  )
  const longest = matched.reduce((len, i) => Math.max(len, i.href.length), 0)

  const baseLinkCls =
    "leading-none pt-4.5 pb-2.5 px-4 text-[0.85rem] tracking-tight font-semibold transition-colors border-b-2"
  const activeCls = "text-primary border-primary"
  const inactiveCls = "text-slate-700 border-transparent hover:text-primary/80"

  return (
    <div className="px-content bg-white border-b border-line">
      <div className="flex items-center gap-6">
        {NAV_ITEMS.map(({ href, label }) => {
          const isMatch = pathname === href || pathname.startsWith(href + "/")
          const active = isMatch && href.length === longest
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`${baseLinkCls} ${active ? activeCls : inactiveCls}`}
            >
              {label}
            </Link>
          )
        })}
      </div>
    </div>
  )
}
