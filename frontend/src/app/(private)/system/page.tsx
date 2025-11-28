"use client"

import TabButton from "@/components/common/button/TabButton"
import { useState } from "react"
import BroadcastForm from "./components/BroadcastForm"
import SchedulerJobs from "./components/SchedulerJobs"
import SystemLinks from "./components/SystemLinks"
import WebhookLogsTab from "./components/WebhookLogsTab"

export default function SystemPage() {
  const [tab, setTab] = useState<TabKey>("integrations")
  const [activeIntegration, setActiveIntegration] = useState<IntegrationOption | null>(null)

  return (
    <section>
      <div className="px-content pt-2.5 flex border-b border-line bg-slate-50">
        {tabs.map(({ key, label }) => (
          <TabButton key={key} active={tab === key} onClick={() => setTab(key)} label={label} />
        ))}
      </div>

      <div className="p-content">
        {/* Tab content */}
        {tab === "webhook" && <WebhookLogsTab />}
        {tab === "jobs" && <SchedulerJobs />}
        {tab === "broadcast" && <BroadcastForm />}
        {tab === "links" && <SystemLinks />}
        {tab === "integrations" && (
          <section className="space-y-8">
            <header className="space-y-2 pt-6 text-left">
              <p className="text-lg font-semibold text-gray-900">Kết nối ứng dụng bên ngoài</p>
              <p className="text-sm text-gray-500">
                Chọn nhà cung cấp để đồng bộ đơn hàng, vận hành và kế toán. Mỗi ứng dụng có thể cấu hình nhiều tài khoản khác nhau.
              </p>
            </header>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-3">
                {integrationOptions.map((integration) => {
                  const isActive = activeIntegration?.id === integration.id

                  return (
                    <article
                      key={integration.id}
                      className={`rounded-df border bg-white p-4 transition ${
                        isActive ? "border-primary ring-2 ring-primary/25" : "border-line hover:border-primary/30"
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-df bg-slate-100 text-sm font-semibold text-slate-700">
                          {integration.initials}
                        </div>

                        <div className="space-y-1">
                          <p className="text-base font-semibold text-gray-900">{integration.name}</p>
                          <p className="text-sm text-gray-500">{integration.description}</p>
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveIntegration(integration)}
                          className="inline-flex items-center rounded-[6px] bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90"
                        >
                          Kết nối
                        </button>
                        <button
                          type="button"
                          className="inline-flex items-center rounded-[6px] border border-line px-4 py-2 text-sm font-semibold text-gray-700 hover:border-primary/40"
                        >
                          Tìm hiểu thêm
                        </button>
                        <div className="ml-auto text-xs text-gray-400">{integration.tags.join(" • ")}</div>
                      </div>
                    </article>
                  )
                })}
              </div>

              <aside className="rounded-df border border-line bg-white p-6">
                {activeIntegration ? (
                  <IntegrationConfigPanel integration={activeIntegration} />
                ) : (
                  <div className="flex h-full flex-col justify-center gap-1 text-left text-sm text-gray-500">
                    <p className="font-medium text-gray-700">Chọn ứng dụng để bắt đầu cấu hình</p>
                    <p className="text-xs text-gray-400">Bạn có thể thêm nhiều tài khoản cho cùng một nhà cung cấp.</p>
                  </div>
                )}
              </aside>
            </div>
          </section>
        )}
        {/* {tab === "config" && <div className="text-center mx-auto">Config content...</div>}
          {tab === "logs" && <div className="text-center mx-auto">Logs content...</div>}
          */}
      </div>
    </section>
  )
}

/* ---------------- UI helper ---------------- */
type TabKey = "jobs" | "broadcast" | "config" | "links" | "logs" | "integrations" | "webhook"

const tabs: { key: TabKey; label: string }[] = [
  { key: "integrations", label: "Tích hợp bên ngoài" },
  { key: "webhook", label: "Lịch sử Webhook" },
  { key: "jobs", label: "Tác vụ hệ thống" },
  { key: "broadcast", label: "Thông báo realtime" },
  { key: "config", label: "Cấu hình hệ thống" },
  { key: "links", label: "Liên kết hệ thống" },
]

function IntegrationConfigPanel({ integration }: { integration: IntegrationOption }) {
  const connections = integrationConnections[integration.id] ?? []

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="text-base font-semibold text-gray-900">Thiết lập {integration.name}</p>
        <p className="text-sm text-gray-500">Điền token/credentials để kích hoạt kết nối. Bạn có thể thêm nhiều tài khoản.</p>
      </header>

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
        }}
      >
        <div className="space-y-1.5">
          <label className="text-xs font-medium uppercase tracking-wide text-gray-500">Tên hiển thị</label>
          <input
            placeholder="Chi nhánh Quận 1"
            className="w-full rounded-df border border-line px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium uppercase tracking-wide text-gray-500">API token / Key</label>
          <input
            placeholder="ghn_xxx_xxx"
            className="w-full rounded-df border border-line px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium uppercase tracking-wide text-gray-500">Webhook secret</label>
          <input
            placeholder="Tùy chọn"
            className="w-full rounded-df border border-line px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium uppercase tracking-wide text-gray-500">Ghi chú</label>
          <textarea
            rows={3}
            placeholder="Ví dụ: sử dụng cho team telesale miền Nam."
            className="w-full rounded-df border border-line px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <button
          type="submit"
          className="w-full rounded-[6px] bg-primary py-2.5 text-sm font-semibold text-white hover:bg-primary/90"
        >
          Lưu kết nối
        </button>
      </form>

      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Kết nối hiện có</p>
        {connections.length === 0 ? (
          <p className="text-sm text-gray-400">Chưa có kết nối nào cho ứng dụng này.</p>
        ) : (
          <ul className="space-y-3">
            {connections.map((connection) => (
              <li
                key={connection.id}
                className="rounded-df border border-line bg-slate-50 px-4 py-3 text-sm text-gray-600"
              >
                <div className="flex items-center gap-2">
                  <p className="font-medium text-gray-800">{connection.name}</p>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-600">{connection.status}</span>
                </div>
                <p className="text-xs text-gray-400">Token • ⋯{connection.tokenLast4}</p>
                <p className="text-xs text-gray-400">Cập nhật {connection.updatedAt}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

type IntegrationOption = {
  id: string
  name: string
  initials: string
  description: string
  tags: string[]
}

const integrationOptions: IntegrationOption[] = [
  {
    id: "ghn",
    name: "Giao Hàng Nhanh",
    initials: "GHN",
    description: "Đồng bộ trạng thái đơn giao hàng, in vận đơn trực tiếp và kiểm soát phí ship trong dashboard.",
    tags: ["Vận chuyển", "Webhook"],
  },
  {
    id: "ghtk",
    name: "Giao Hàng Tiết Kiệm",
    initials: "GHTK",
    description: "Kết nối tài khoản shop để nhận cập nhật thời gian thực, quản lý hoàn trả và soát đối soát COD.",
    tags: ["Vận chuyển", "COD"],
  },
  {
    id: "vtp",
    name: "Viettel Post",
    initials: "VTP",
    description: "Tự động tạo mã vận đơn, cấu hình điểm lấy hàng, token và thông tin người gửi chỉ một lần.",
    tags: ["Logistics"],
  },
  {
    id: "misa",
    name: "MISA",
    initials: "MS",
    description: "Đẩy chứng từ bán hàng sang MISA để kế toán cân đối tồn kho, doanh thu và công nợ.",
    tags: ["Kế toán", "API"],
  },
]

const integrationConnections: Record<string, IntegrationConnection[]> = {
  ghn: [
    { id: "ghn-hcm", name: "GHN - HCM", tokenLast4: "5QZ7", status: "Active", updatedAt: "5 phút trước" },
    { id: "ghn-hn", name: "GHN - Hà Nội", tokenLast4: "P9CD", status: "Active", updatedAt: "12 phút trước" },
  ],
  misa: [{ id: "misa-main", name: "MISA - Tổng", tokenLast4: "1C0D", status: "Active", updatedAt: "Hôm qua" }],
}

type IntegrationConnection = {
  id: string
  name: string
  tokenLast4: string
  status: "Active" | "Paused"
  updatedAt: string
}
