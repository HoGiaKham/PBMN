import Link from "next/link"
import React from "react"

export default function Navigation() {
  return (
    <div className="px-content bg-slate-50 border-b border-line">
      <div className=""></div>
      <div className="flex items-center gap-8">
        <Link
          href={"/workflow-logs/batches"}
          className="leading-none pt-4.5 pb-3.5 text-[0.85rem] tracking-tight font-semibold text-slate-700"
        >
          Lịch sử
        </Link>
        <Link
          href={"/workflow-logs/runs"}
          className="leading-none pt-4.5 pb-3.5 text-[0.85rem] tracking-tight font-semibold text-slate-700"
        >
          Lịch sử chạy
        </Link>
        <Link
          href={"/workflow-logs/accounts"}
          className="leading-none pt-4.5 pb-3.5 text-[0.85rem] tracking-tight font-semibold text-slate-700"
        >
          Lịch sử tài khoản
        </Link>
        <Link
          href={"/workflow-logs/accounts/action-events"}
          className="leading-none pt-4.5 pb-3.5 text-[0.85rem] tracking-tight font-semibold text-slate-700"
        >
          Lịch sử thay đổi quảng cáo
        </Link>
        <Link
          href={"/workflow-logs/accounts/ad-events"}
          className="leading-none pt-4.5 pb-3.5 text-[0.85rem] tracking-tight font-semibold text-slate-700"
        >
          Lịch sử thao tác quảng cáo
        </Link>
      </div>
    </div>
  )
}
