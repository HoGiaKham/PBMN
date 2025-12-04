"use client"

import { GrLineChart } from "react-icons/gr"

export default function TelesalesTaskMarketingPage() {
  return (
    <div className="w-full">
      <div className="border-b border-line bg-white px-4 py-content shadow">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
            <GrLineChart className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-gray-900">
              Báo cáo tác nghiệp Marketing
            </h1>
            <p className="text-sm text-gray-500">
              Báo cáo tác nghiệp cho đội ngũ Marketing
            </p>
          </div>
        </div>
      </div>

      <div className="bg-slate-50 p-content">
        <div className="rounded-lg border border-line bg-white p-8">
          <div className="text-center text-gray-500">
            <p className="text-sm">Trang đang được phát triển</p>
          </div>
        </div>
      </div>
    </div>
  )
}

