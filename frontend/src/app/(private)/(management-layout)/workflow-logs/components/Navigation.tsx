"use client"

import TabButton from "@/components/common/button/TabButton";
import { usePathname, useRouter } from "next/navigation";

type NavItem = { href: string; label: string }

const NAV_ITEMS: NavItem[] = [
  { href: "/workflow-logs/batches", label: "Danh sách phiên xử lý" },
  { href: "/workflow-logs/runs", label: "Chi tiết phiên xử lý" },
  { href: "/workflow-logs/accounts", label: "Lịch sử tài khoản" },
  { href: "/workflow-logs/accounts/ad-events", label: "Kiểm tra quảng cáo" },
  { href: "/workflow-logs/accounts/action-events", label: "Hành động sau kiểm tra" },
]


export default function Navigation() {
  const pathname = usePathname()
  const router = useRouter()

  // Các item phù hợp (bằng hoặc là prefix của path hiện tại)
  const matched = NAV_ITEMS.filter(
    (i) => pathname === i.href || pathname.startsWith(i.href + "/"),
  )
  const longest = matched.reduce((len, i) => Math.max(len, i.href.length), 0)

  return (
    <div className="px-content pt-content bg-slate-50 border-b border-line">
      <div className="flex items-center gap-1">
        {NAV_ITEMS.map(({ href, label }) => {
          const isMatch = pathname === href || pathname.startsWith(href + "/")
          const active = isMatch && href.length === longest

          return (
            <TabButton
              key={href}
              active={active}
              label={label}
              onClick={() => router.push(href)}
            />
          )
        })}
      </div>
    </div>
  )
}
